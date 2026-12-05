package com.example.trip_advisor_api.controller

import com.example.trip_advisor_api.model.Activity
import com.example.trip_advisor_api.repository.ActivityRepository
import com.example.trip_advisor_api.repository.DestinationRepository
import com.example.trip_advisor_api.service.AccountService
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.Mockito.`when`
import org.mockito.Mockito.verify
import org.mockito.Mockito.verifyNoInteractions
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import org.springframework.web.server.ResponseStatusException
import java.time.OffsetDateTime
import java.util.UUID

@WebMvcTest(ActivityController::class)
class ActivityControllerTest {

    @Autowired
    private lateinit var mockMvc: MockMvc

    @MockitoBean
    private lateinit var activityRepository: ActivityRepository

    @MockitoBean
    private lateinit var destinationRepository: DestinationRepository

    @MockitoBean
    private lateinit var accountService: AccountService

    @BeforeEach
    fun setup() {
        `when`(accountService.getAuthenticatedUserIdFromAuthorization("Bearer valid-token"))
            .thenReturn(UUID.randomUUID())
        `when`(accountService.getAuthenticatedUserIdFromAuthorization(null))
            .thenThrow(ResponseStatusException(HttpStatus.UNAUTHORIZED, "A valid access token is required"))
    }

    @Test
    fun `GET all activities should return 200 OK and a list of activities`() {
        val fakeActivity = Activity(
            id = UUID.randomUUID(),
            destinationId = UUID.randomUUID(),
            title = "Mocked Test Activity",
            scheduledAt = OffsetDateTime.now(),
            createdAt = OffsetDateTime.now()
        )

        `when`(activityRepository.findAll()).thenReturn(listOf(fakeActivity))

        mockMvc.perform(get("/api/v1/activities").header("Authorization", "Bearer valid-token"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$[0].title").value("Mocked Test Activity"))
    }

    @Test
    fun `DELETE activity should return 204 No Content when successful`() {
        val activityId = UUID.randomUUID()
        `when`(activityRepository.existsById(activityId)).thenReturn(true)

        mockMvc.perform(delete("/api/v1/activities/$activityId").header("Authorization", "Bearer valid-token"))
            .andExpect(status().isNoContent)

        verify(activityRepository).deleteById(activityId)
    }

    @Test
    fun `PUT activity should update its title and return the updated activity`() {
        val activityId = UUID.randomUUID()
        val activity = Activity(
            id = activityId,
            destinationId = UUID.randomUUID(),
            title = "Old title",
            scheduledAt = OffsetDateTime.parse("2026-12-01T10:00:00Z")
        )
        val newScheduledAt = OffsetDateTime.parse("2026-12-02T14:30:00Z")
        val updatedActivity = activity.copy(
            title = "Updated title",
            scheduledAt = newScheduledAt
        )
        `when`(activityRepository.findById(activityId)).thenReturn(java.util.Optional.of(activity))
        `when`(activityRepository.save(updatedActivity)).thenReturn(updatedActivity)

        mockMvc.perform(
            put("/api/v1/activities/$activityId")
                .header("Authorization", "Bearer valid-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""{"title":"Updated title","scheduledAt":"2026-12-02T14:30:00Z"}""")
        )
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.id").value(activityId.toString()))
            .andExpect(jsonPath("$.title").value("Updated title"))
            .andExpect(jsonPath("$.scheduledAt").value("2026-12-02T14:30:00Z"))

        verify(activityRepository).save(updatedActivity)
    }

    @Test
    fun `PUT activity should return 404 when activity does not exist`() {
        val activityId = UUID.randomUUID()
        `when`(activityRepository.findById(activityId)).thenReturn(java.util.Optional.empty())

        mockMvc.perform(
            put("/api/v1/activities/$activityId")
                .header("Authorization", "Bearer valid-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""{"title":"Updated title"}""")
        )
            .andExpect(status().isNotFound)
    }

    @Test
    fun `all activity routes reject requests without authentication`() {
        val activityId = UUID.randomUUID()
        val requests = listOf(
            get("/api/v1/activities"),
            get("/api/v1/activities/destinations"),
            get("/api/v1/activities/$activityId"),
            post("/api/v1/activities")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""{"destinationId":"${UUID.randomUUID()}","title":"Test"}"""),
            put("/api/v1/activities/$activityId")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""{"title":"Updated title"}"""),
            delete("/api/v1/activities/$activityId")
        )

        requests.forEach { request ->
            mockMvc.perform(request).andExpect(status().isUnauthorized)
        }

        verifyNoInteractions(activityRepository, destinationRepository)
    }
}