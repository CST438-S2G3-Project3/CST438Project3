package com.example.trip_advisor_api.service

import com.example.trip_advisor_api.model.Trip
import com.example.trip_advisor_api.repository.ActivityRepository
import com.example.trip_advisor_api.repository.DestinationRepository
import com.example.trip_advisor_api.repository.TripRepository
import io.restassured.RestAssured
import io.restassured.http.ContentType
import org.hamcrest.Matchers.equalTo
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.Mockito.`when`
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.web.server.LocalServerPort
import org.springframework.http.HttpStatus
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.web.server.ResponseStatusException
import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.junit.jupiter.Container
import org.testcontainers.junit.jupiter.Testcontainers
import java.util.UUID
import org.springframework.jdbc.core.JdbcTemplate

@Testcontainers
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT
)
@ActiveProfiles("test")
class DestinationApiIntegrationTest {

    companion object {
        @Container
        @JvmStatic
        val postgres =
            PostgreSQLContainer<Nothing>("postgres:16-alpine")

        @JvmStatic
        @DynamicPropertySource
        fun databaseProperties(
            registry: DynamicPropertyRegistry
        ) {
            registry.add("spring.datasource.url") {
                postgres.jdbcUrl
            }

            registry.add("spring.datasource.username") {
                postgres.username
            }

            registry.add("spring.datasource.password") {
                postgres.password
            }

            registry.add("spring.jpa.hibernate.ddl-auto") {
                "create-drop"
            }

            registry.add("SUPABASE_DB_USER") {
                postgres.username
            }

            registry.add("SUPABASE_DB_PASSWORD") {
                postgres.password
            }

            registry.add("SUPABASE_URL") {
                "https://example.supabase.co"
            }

            registry.add("SUPABASE_SERVICE_ROLE_KEY") {
                "test-service-role-key"
            }
        }
    }

    @LocalServerPort
    private var port: Int = 0

    @Autowired
    private lateinit var tripRepository: TripRepository

    @Autowired
    private lateinit var destinationRepository: DestinationRepository

    @Autowired
    private lateinit var activityRepository: ActivityRepository

    @Autowired
    private lateinit var jdbcTemplate: JdbcTemplate

    @MockitoBean
    private lateinit var accountService: AccountService

    private val ownerId = UUID.randomUUID()
    private val otherUserId = UUID.randomUUID()

    private val ownerToken = "Bearer owner-token"
    private val otherUserToken = "Bearer other-user-token"

    @BeforeEach
    fun setUp() {
        activityRepository.deleteAll()
        destinationRepository.deleteAll()
        tripRepository.deleteAll()

        `when`(
            accountService.getAuthenticatedUserIdFromAuthorization(
                ownerToken
            )
        ).thenReturn(ownerId)

        `when`(
            accountService.getAuthenticatedUserIdFromAuthorization(
                otherUserToken
            )
        ).thenReturn(otherUserId)

        `when`(
            accountService.getAuthenticatedUserIdFromAuthorization(null)
        ).thenThrow(
            ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "A valid access token is required"
            )
        )

        RestAssured.baseURI = "http://localhost"
        RestAssured.port = port
        RestAssured.basePath = "/api/v1"
    }

    private fun createTripFor(userId: UUID): UUID {
    val tripId = UUID.randomUUID()

    jdbcTemplate.update(
        """
        INSERT INTO trips (id, user_id, name)
        VALUES (?, ?, ?)
        """.trimIndent(),
        tripId,
        userId,
        "Owner's trip"
    )

    return tripId
}

    @Test
    fun `user cannot access another user's destinations`() {
        val ownerTripId = createTripFor(ownerId)

        RestAssured
            .given()
            .header("Authorization", otherUserToken)
            .`when`()
            .get(
                "/trips/{tripId}/destinations",
                ownerTripId
            )
            .then()
            .statusCode(404)
    }

    @Test
    fun `owner can create a destination`() {
        val ownerTripId = createTripFor(ownerId)

        RestAssured
            .given()
            .header("Authorization", ownerToken)
            .contentType(ContentType.JSON)
            .body(
                """
                {
                    "name": "Monterey Bay Aquarium",
                    "location": "Monterey"
                }
                """.trimIndent()
            )
            .`when`()
            .post(
                "/trips/{tripId}/destinations",
                ownerTripId
            )
            .then()
            .statusCode(201)
            .body("name", equalTo("Monterey Bay Aquarium"))
            .body("location", equalTo("Monterey"))
    }

    @Test
    fun `owner can list their destinations`() {
        val ownerTripId = createTripFor(ownerId)

        RestAssured
            .given()
            .header("Authorization", ownerToken)
            .contentType(ContentType.JSON)
            .body(
                """
                {
                    "name": "Big Sur",
                    "location": "California"
                }
                """.trimIndent()
            )
            .`when`()
            .post(
                "/trips/{tripId}/destinations",
                ownerTripId
            )
            .then()
            .statusCode(201)

        RestAssured
            .given()
            .header("Authorization", ownerToken)
            .`when`()
            .get(
                "/trips/{tripId}/destinations",
                ownerTripId
            )
            .then()
            .statusCode(200)
            .body("size()", equalTo(1))
            .body("[0].name", equalTo("Big Sur"))
            .body("[0].location", equalTo("California"))
    }

    @Test
    fun `missing authentication is rejected`() {
        val ownerTripId = createTripFor(ownerId)

        RestAssured
            .given()
            .`when`()
            .get(
                "/trips/{tripId}/destinations",
                ownerTripId
            )
            .then()
            .statusCode(401)
    }
}