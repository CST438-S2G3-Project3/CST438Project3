package com.example.trip_advisor_api.controller

import com.example.trip_advisor_api.dto.CreateActivityRequest
import com.example.trip_advisor_api.dto.UpdateActivityRequest
import com.example.trip_advisor_api.model.Activity
import com.example.trip_advisor_api.model.Destination
import com.example.trip_advisor_api.repository.ActivityRepository
import com.example.trip_advisor_api.repository.DestinationRepository
import com.example.trip_advisor_api.service.AccountService
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import java.util.UUID

@RestController
@RequestMapping("/api/v1/activities")
class ActivityController(
    private val activityRepository: ActivityRepository,
    private val destinationRepository: DestinationRepository,
    private val accountService: AccountService
) {

    // ---------------------------------------------------------
    // AUTHENTICATED DESTINATION PICKER
    // ---------------------------------------------------------
    //
    // Used by the Activities management screen.
    // Authentication is still required here because this endpoint
    // is part of the signed-in user's activity-management UI.
    //
    // GET /api/v1/activities/destinations
    // ---------------------------------------------------------

    @GetMapping("/destinations")
    fun getDestinationsForPicker(
        @RequestHeader(
            value = "Authorization",
            required = false
        ) authorizationHeader: String?
    ): ResponseEntity<List<Destination>> {

        authenticate(authorizationHeader)

        return ResponseEntity.ok(
            destinationRepository.findAll()
        )
    }

    // ---------------------------------------------------------
    // PUBLIC ACTIVITY READ
    // ---------------------------------------------------------
    //
    // Used by the public itinerary modal.
    //
    // Example:
    //
    // GET /api/v1/activities?destinationId=<destination UUID>
    //
    // This endpoint intentionally does NOT require an
    // Authorization header because community trip itineraries
    // are publicly viewable.
    //
    // destinationId is required so this endpoint cannot be used
    // to retrieve every activity in the database at once.
    // ---------------------------------------------------------

    @GetMapping
    fun getActivitiesByDestination(
        @RequestParam destinationId: UUID
    ): ResponseEntity<List<Activity>> {

        val activities =
            activityRepository.findByDestinationId(destinationId)

        return ResponseEntity.ok(activities)
    }

    // ---------------------------------------------------------
    // AUTHENTICATED SINGLE ACTIVITY READ
    // ---------------------------------------------------------
    //
    // GET /api/v1/activities/{id}
    // ---------------------------------------------------------

    @GetMapping("/{id}")
    fun getActivityById(
        @PathVariable id: UUID,
        @RequestHeader(
            value = "Authorization",
            required = false
        ) authorizationHeader: String?
    ): ResponseEntity<Activity> {

        authenticate(authorizationHeader)

        val activity = activityRepository.findById(id)

        return if (activity.isPresent) {
            ResponseEntity.ok(activity.get())
        } else {
            ResponseEntity.notFound().build()
        }
    }

    // ---------------------------------------------------------
    // CREATE ACTIVITY
    // ---------------------------------------------------------
    //
    // Authentication is required.
    //
    // POST /api/v1/activities
    // ---------------------------------------------------------

    @PostMapping
    fun addActivity(
        @RequestBody request: CreateActivityRequest,
        @RequestHeader(
            value = "Authorization",
            required = false
        ) authorizationHeader: String?
    ): ResponseEntity<Activity> {

        authenticate(authorizationHeader)

        val newActivity = Activity(
            destinationId = request.destinationId,
            title = request.title,
            scheduledAt = request.scheduledAt
        )

        val savedActivity =
            activityRepository.save(newActivity)

        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(savedActivity)
    }

    // ---------------------------------------------------------
    // UPDATE ACTIVITY
    // ---------------------------------------------------------
    //
    // Authentication is required.
    //
    // PUT /api/v1/activities/{id}
    // ---------------------------------------------------------

    @PutMapping("/{id}")
    fun updateActivity(
        @PathVariable id: UUID,
        @RequestBody request: UpdateActivityRequest,
        @RequestHeader(
            value = "Authorization",
            required = false
        ) authorizationHeader: String?
    ): ResponseEntity<Activity> {

        authenticate(authorizationHeader)

        val existingActivity =
            activityRepository.findById(id)

        if (existingActivity.isEmpty) {
            return ResponseEntity.notFound().build()
        }

        val activity = existingActivity.get()

        val updatedActivity = activity.copy(
            title = request.title,
            scheduledAt =
                request.scheduledAt ?: activity.scheduledAt
        )

        return ResponseEntity.ok(
            activityRepository.save(updatedActivity)
        )
    }

    // ---------------------------------------------------------
    // DELETE ACTIVITY
    // ---------------------------------------------------------
    //
    // Authentication is required.
    //
    // DELETE /api/v1/activities/{id}
    // ---------------------------------------------------------

    @DeleteMapping("/{id}")
    fun deleteActivity(
        @PathVariable id: UUID,
        @RequestHeader(
            value = "Authorization",
            required = false
        ) authorizationHeader: String?
    ): ResponseEntity<Void> {

        authenticate(authorizationHeader)

        return if (activityRepository.existsById(id)) {

            activityRepository.deleteById(id)

            ResponseEntity.noContent().build()

        } else {

            ResponseEntity.notFound().build()
        }
    }

    // ---------------------------------------------------------
    // AUTHENTICATION HELPER
    // ---------------------------------------------------------

    private fun authenticate(
        authorizationHeader: String?
    ) {
        accountService
            .getAuthenticatedUserIdFromAuthorization(
                authorizationHeader
            )
    }
}