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

    // Temporary helper for standalone testing picker
    @GetMapping("/destinations")
    fun getDestinationsForPicker(
        @RequestHeader(value = "Authorization", required = false) authorizationHeader: String?
    ): ResponseEntity<List<Destination>> {
        authenticate(authorizationHeader)
        return ResponseEntity.ok(destinationRepository.findAll())
    }

    // Retrieve all activities, or filter by destinationId if provided
    @GetMapping
    fun getAllActivities(
        @RequestParam(required = false) destinationId: UUID?,
        @RequestHeader(value = "Authorization", required = false) authorizationHeader: String?
    ): ResponseEntity<List<Activity>> {
        authenticate(authorizationHeader)
        val activities = if (destinationId != null) {
            activityRepository.findByDestinationId(destinationId)
        } else {
            activityRepository.findAll()
        }
        return ResponseEntity.ok(activities)
    }

    // Retrieve a SINGLE activity by its ID
    @GetMapping("/{id}")
    fun getActivityById(
        @PathVariable id: UUID,
        @RequestHeader(value = "Authorization", required = false) authorizationHeader: String?
    ): ResponseEntity<Activity> {
        authenticate(authorizationHeader)
        val activity = activityRepository.findById(id)
        return if (activity.isPresent) {
            ResponseEntity.ok(activity.get())
        } else {
            ResponseEntity.notFound().build()
        }
    }

    @PostMapping
    fun addActivity(
        @RequestBody request: CreateActivityRequest,
        @RequestHeader(value = "Authorization", required = false) authorizationHeader: String?
    ): ResponseEntity<Activity> {
        authenticate(authorizationHeader)
        val newActivity = Activity(
            destinationId = request.destinationId,
            title = request.title,
            scheduledAt = request.scheduledAt
        )

        val savedActivity = activityRepository.save(newActivity)
        return ResponseEntity.status(HttpStatus.CREATED).body(savedActivity)
    }

    @PutMapping("/{id}")
    fun updateActivity(
        @PathVariable id: UUID,
        @RequestBody request: UpdateActivityRequest,
        @RequestHeader(value = "Authorization", required = false) authorizationHeader: String?
    ): ResponseEntity<Activity> {
        authenticate(authorizationHeader)
        val existingActivity = activityRepository.findById(id)
        if (existingActivity.isEmpty) {
            return ResponseEntity.notFound().build()
        }

        val activity = existingActivity.get()
        val updatedActivity = activity.copy(
            title = request.title,
            scheduledAt = request.scheduledAt ?: activity.scheduledAt
        )
        return ResponseEntity.ok(activityRepository.save(updatedActivity))
    }

    @DeleteMapping("/{id}")
    fun deleteActivity(
        @PathVariable id: UUID,
        @RequestHeader(value = "Authorization", required = false) authorizationHeader: String?
    ): ResponseEntity<Void> {
        authenticate(authorizationHeader)
        return if (activityRepository.existsById(id)) {
            activityRepository.deleteById(id)
            ResponseEntity.noContent().build()
        } else {
            ResponseEntity.notFound().build()
        }
    }

    private fun authenticate(authorizationHeader: String?) {
        accountService.getAuthenticatedUserIdFromAuthorization(authorizationHeader)
    }
}