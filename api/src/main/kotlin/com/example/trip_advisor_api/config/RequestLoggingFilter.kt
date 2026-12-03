package com.example.trip_advisor_api.config

import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.slf4j.LoggerFactory
import org.springframework.core.Ordered
import org.springframework.core.annotation.Order
import org.springframework.stereotype.Component
import org.springframework.web.filter.OncePerRequestFilter
import java.util.UUID
import java.util.concurrent.TimeUnit

/**
 * Logs one completion summary for each synchronous HTTP request.
 *
 * Generates a server-owned request ID and returns it in X-Request-ID.
 * Does not log query strings, request bodies, cookies, or authorization headers.
 * The application's current controllers use synchronous request handling.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class RequestLoggingFilter : OncePerRequestFilter() {

    private val requestLogger =
        LoggerFactory.getLogger(RequestLoggingFilter::class.java)

    /** Adds the request ID and records the request outcome and duration. */
    override fun doFilterInternal(
        request: HttpServletRequest,
        response: HttpServletResponse,
        filterChain: FilterChain
    ) {
        val requestId = UUID.randomUUID().toString()
        val startedAt = System.nanoTime()
        var completed = false

        response.setHeader("X-Request-ID", requestId)

        try {
            filterChain.doFilter(request, response)
            completed = true
        } finally {
            val durationMs = TimeUnit.NANOSECONDS.toMillis(
                System.nanoTime() - startedAt
            )

            // An exception escaping the chain must not be logged as a success.
            val status = if (completed) response.status else 500

            requestLogger.info(
                "requestId={} method={} path={} status={} durationMs={}",
                requestId,
                safeLogValue(request.method),
                safeLogValue(request.requestURI),
                status,
                durationMs
            )
        }
    }

    private fun safeLogValue(value: String): String =
        value.replace(Regex("""[\p{Cntrl}]"""), "_").take(2048)
}