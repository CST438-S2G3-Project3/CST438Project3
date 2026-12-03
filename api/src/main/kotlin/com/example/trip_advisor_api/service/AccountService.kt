package com.example.trip_advisor_api.service

import jakarta.persistence.EntityManager
import jakarta.persistence.PersistenceContext
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import tools.jackson.databind.ObjectMapper
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.util.UUID

@Service
class AccountService(
    private val objectMapper: ObjectMapper
) {
    @PersistenceContext
    private lateinit var entityManager: EntityManager

    private val httpClient = HttpClient.newHttpClient()

    @Transactional
    fun removeAccount(authorizationHeader: String?) {
        val userId =
            getAuthenticatedUserIdFromAuthorization(
                authorizationHeader
            )

        deleteSupabaseAuthUser(userId)

        entityManager.createNativeQuery(
            """
            delete from activities
            where destination_id in (
                select d.id
                from destinations d
                join trips t on t.id = d.trip_id
                where t.user_id = :userId
            )
            """.trimIndent()
        )
            .setParameter("userId", userId)
            .executeUpdate()

        entityManager.createNativeQuery(
            """
            delete from destinations
            where trip_id in (
                select id
                from trips
                where user_id = :userId
            )
            """.trimIndent()
        )
            .setParameter("userId", userId)
            .executeUpdate()

        entityManager.createNativeQuery(
            "delete from trips where user_id = :userId"
        )
            .setParameter("userId", userId)
            .executeUpdate()

        entityManager.createNativeQuery(
            "delete from profiles where id = :userId"
        )
            .setParameter("userId", userId)
            .executeUpdate()

        deleteSupabaseAuthUser(userId)
    }

    fun getAuthenticatedUserIdFromAuthorization(
        authorizationHeader: String?
    ): UUID {

        val accessToken = authorizationHeader
            ?.takeIf { it.startsWith("Bearer ") }
            ?.removePrefix("Bearer ")
            ?.trim()
            ?.takeIf { it.isNotEmpty() }
            ?: throw ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "A valid access token is required"
            )

        return getAuthenticatedUserId(accessToken)
    }

    private fun getAuthenticatedUserId(accessToken: String): UUID {
        val response = httpClient.send(
            HttpRequest.newBuilder()
                .uri(URI.create("${supabaseUrl()}/auth/v1/user"))
                .header("Authorization", "Bearer $accessToken")
                .header("apikey", serviceRoleKey())
                .GET()
                .build(),
            HttpResponse.BodyHandlers.ofString()
        )

        if (response.statusCode() !in 200..299) {
            throw ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid or expired access token"
            )
        }

        val userId = objectMapper
            .readTree(response.body())
            .get("id")
            ?.asText()
            ?: throw ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Authenticated user ID was not found"
            )

        return try {
            UUID.fromString(userId)
        } catch (_: IllegalArgumentException) {
            throw ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Authenticated user ID is invalid"
            )
        }
    }

    private fun deleteSupabaseAuthUser(
    userId: UUID
) {
    val serviceRoleKey = serviceRoleKey()

    val response = httpClient.send(
        HttpRequest.newBuilder()
            .uri(
                URI.create(
                    "${supabaseUrl()}/auth/v1/admin/users/$userId"
                )
            )
            .header(
                "Authorization",
                "Bearer $serviceRoleKey"
            )
            .header(
                "apikey",
                serviceRoleKey
            )
            .DELETE()
            .build(),
        HttpResponse.BodyHandlers.ofString()
    )

    if (response.statusCode() !in 200..299) {
        println(
            "Supabase account deletion failed: " +
                "${response.statusCode()} ${response.body()}"
        )

        throw ResponseStatusException(
            HttpStatus.BAD_GATEWAY,
            "Unable to remove authentication account"
        )
    }
}

    private fun supabaseUrl(): String =
        System.getenv("SUPABASE_URL")
            ?: throw IllegalStateException("SUPABASE_URL is missing")

    private fun serviceRoleKey(): String =
        System.getenv("SUPABASE_SERVICE_ROLE_KEY")
            ?: throw IllegalStateException(
                "SUPABASE_SERVICE_ROLE_KEY is missing"
            )
}