package com.example.trip_advisor_api.config

import ch.qos.logback.classic.Level
import ch.qos.logback.classic.Logger
import ch.qos.logback.classic.spi.ILoggingEvent
import ch.qos.logback.core.read.ListAppender
import jakarta.servlet.FilterChain
import jakarta.servlet.ServletException
import jakarta.servlet.http.HttpServletResponse
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.slf4j.LoggerFactory
import org.springframework.mock.web.MockHttpServletRequest
import org.springframework.mock.web.MockHttpServletResponse
import java.util.UUID

class RequestLoggingFilterTest {

    private val filter = RequestLoggingFilter()
    private val logger =
        LoggerFactory.getLogger(RequestLoggingFilter::class.java) as Logger

    private lateinit var appender: ListAppender<ILoggingEvent>
    private var previousLevel: Level? = null

    @BeforeEach
    fun captureLogs() {
        previousLevel = logger.level
        logger.level = Level.INFO

        appender = ListAppender<ILoggingEvent>()
        appender.start()
        logger.addAppender(appender)
    }

    @AfterEach
    fun stopCapturingLogs() {
        logger.detachAppender(appender)
        appender.stop()
        logger.level = previousLevel
    }

    @Test
    fun `response and log share a generated request ID`() {
        val request = MockHttpServletRequest("GET", "/actuator/health")
        val response = MockHttpServletResponse()

        filter.doFilter(request, response, FilterChain { _, result ->
            (result as HttpServletResponse).status = 200
        })

        val requestId = response.getHeader("X-Request-ID")
        assertNotNull(requestId)
        UUID.fromString(requestId!!)

        assertEquals(1, appender.list.size)

        val message = appender.list.single().formattedMessage
        assertTrue(message.contains("requestId=$requestId"))
        assertTrue(message.contains("method=GET"))
        assertTrue(message.contains("path=/actuator/health"))
        assertTrue(message.contains("status=200"))
        assertTrue(Regex("""durationMs=\d+""").containsMatchIn(message))
    }

    @Test
    fun `each request gets a new ID instead of trusting the incoming header`() {
        val ids = mutableSetOf<String>()

        repeat(2) {
            val request = MockHttpServletRequest("GET", "/api/v1/trips")
            request.addHeader("X-Request-ID", "client-controlled-id")
            val response = MockHttpServletResponse()

            filter.doFilter(request, response, FilterChain { _, _ -> })

            val requestId = response.getHeader("X-Request-ID")!!
            assertNotEquals("client-controlled-id", requestId)
            UUID.fromString(requestId)
            ids.add(requestId)
        }

        assertEquals(2, ids.size)
        assertEquals(2, appender.list.size)
    }

    @Test
    fun `logs the actual response status`() {
        val request = MockHttpServletRequest("GET", "/missing")
        val response = MockHttpServletResponse()

        filter.doFilter(request, response, FilterChain { _, result ->
            (result as HttpServletResponse).status = 404
        })

        assertEquals(404, response.status)
        assertEquals(1, appender.list.size)
        assertTrue(
            appender.list.single().formattedMessage.contains("status=404")
        )
    }

    @Test
    fun `escaping exception is logged as failure and rethrown`() {
        val request = MockHttpServletRequest("GET", "/api/v1/trips")
        val response = MockHttpServletResponse()
        val failure = ServletException("Test failure")

        val thrown = assertThrows(ServletException::class.java) {
            filter.doFilter(request, response, FilterChain { _, _ ->
                throw failure
            })
        }

        assertSame(failure, thrown)
        assertNotNull(response.getHeader("X-Request-ID"))
        assertEquals(1, appender.list.size)
        assertTrue(
            appender.list.single().formattedMessage.contains("status=500")
        )
    }

    @Test
    fun `logs exclude query strings credentials cookies and request bodies`() {
        val request = MockHttpServletRequest("POST", "/api/v1/trips")
        request.queryString = "token=secret-query-value"
        request.addHeader("Authorization", "Bearer secret-auth-value")
        request.addHeader("Cookie", "session=secret-cookie-value")
        request.setContent("secret-body-value".toByteArray())

        filter.doFilter(
            request,
            MockHttpServletResponse(),
            FilterChain { _, _ -> }
        )

        val message = appender.list.single().formattedMessage
        assertTrue(message.contains("path=/api/v1/trips"))

        for (secret in listOf(
            "secret-query-value",
            "secret-auth-value",
            "secret-cookie-value",
            "secret-body-value"
        )) {
            assertFalse(message.contains(secret))
        }
    }

    @Test
    fun `control characters cannot create extra log lines`() {
        val request = MockHttpServletRequest("GET", "/test\r\nforged-entry")

        filter.doFilter(
            request,
            MockHttpServletResponse(),
            FilterChain { _, _ -> }
        )

        val message = appender.list.single().formattedMessage
        assertFalse(message.contains('\r'))
        assertFalse(message.contains('\n'))
        assertTrue(message.contains("path=/test__forged-entry"))
    }
}