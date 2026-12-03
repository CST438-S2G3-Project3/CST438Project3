package com.example.trip_advisor_api.config

import ch.qos.logback.classic.Level
import ch.qos.logback.classic.Logger
import ch.qos.logback.classic.spi.ILoggingEvent
import ch.qos.logback.core.read.ListAppender
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.autoconfigure.EnableAutoConfiguration
import org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration
import org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.context.annotation.Configuration
import org.springframework.context.annotation.Import
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.*
import java.util.UUID

/**
 * Tests the actual Actuator endpoint and logging filter.
 * Database auto-configuration is excluded only in this isolated test context.
 */
@SpringBootTest(classes = [HealthEndpointTest.TestApplication::class])
@AutoConfigureMockMvc
class HealthEndpointTest {

    @Configuration(proxyBeanMethods = false)
    @EnableAutoConfiguration(
        exclude = [
            DataSourceAutoConfiguration::class,
            HibernateJpaAutoConfiguration::class
        ]
    )
    @Import(RequestLoggingFilter::class)
    class TestApplication

    @Autowired
    private lateinit var mvc: MockMvc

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
    fun `health returns UP and a matching request log without exposing details`() {
        val result = mvc.perform(get("/actuator/health"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.status").value("UP"))
            .andExpect(jsonPath("$.components").doesNotExist())
            .andExpect(jsonPath("$.details").doesNotExist())
            .andExpect(header().exists("X-Request-ID"))
            .andReturn()

        val requestId = result.response.getHeader("X-Request-ID")!!
        UUID.fromString(requestId)

        val matchingLogs = appender.list.filter {
            it.formattedMessage.contains("requestId=$requestId ")
        }

        assertEquals(1, matchingLogs.size)
        assertTrue(
            matchingLogs.single().formattedMessage.contains(
                "method=GET path=/actuator/health status=200"
            )
        )
    }

    @Test
    fun `sensitive actuator endpoints are not exposed`() {
        mvc.perform(get("/actuator/env"))
            .andExpect(status().isNotFound())

        mvc.perform(get("/actuator/configprops"))
            .andExpect(status().isNotFound())
    }
}