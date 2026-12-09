package com.example.trip_advisor_api.controller

import com.example.trip_advisor_api.dto.CreateDestinationRequest
import com.example.trip_advisor_api.dto.UpdateDestinationRequest
import com.example.trip_advisor_api.model.Destination
import com.example.trip_advisor_api.service.AccountService
import com.example.trip_advisor_api.service.DestinationService
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import java.util.UUID

/**
 * Destination operations for trips.
 *
 * Public reads are available for community itinerary viewing.
 * Create, update, delete, and owner-specific reads require authentication.
 */
@RestController
@RequestMapping("/api/v1/trips/{tripId}/destinations")
class DestinationController(
    private val service: DestinationService,
    private val accountService: AccountService
) {

    // ---------------------------------------------------------
    // PUBLIC READ
    // GET /api/v1/trips/{tripId}/destinations/public
    // ---------------------------------------------------------

    @GetMapping("/public")
    fun listPublic(
        @PathVariable("tripId") tripId: UUID
    ): List<Destination> =
        service.listPublicDestinations(tripId)

    // ---------------------------------------------------------
    // AUTHENTICATED OWNER READ
    // GET /api/v1/trips/{tripId}/destinations
    // ---------------------------------------------------------

    @GetMapping
    fun list(
        @PathVariable("tripId") tripId: UUID,
        @RequestHeader(
            value = "Authorization",
            required = false
        ) authorizationHeader: String?
    ): List<Destination> =
        service.listDestinations(
            tripId,
            accountService.getAuthenticatedUserIdFromAuthorization(
                authorizationHeader
            )
        )

    // ---------------------------------------------------------
    // CREATE
    // POST /api/v1/trips/{tripId}/destinations
    // ---------------------------------------------------------

    @PostMapping
    fun create(
        @PathVariable("tripId") tripId: UUID,
        @RequestBody request: CreateDestinationRequest,
        @RequestHeader(
            value = "Authorization",
            required = false
        ) authorizationHeader: String?
    ): ResponseEntity<Destination> =
        ResponseEntity
            .status(HttpStatus.CREATED)
            .body(
                service.createDestination(
                    tripId,
                    accountService.getAuthenticatedUserIdFromAuthorization(
                        authorizationHeader
                    ),
                    request
                )
            )

    // ---------------------------------------------------------
    // UPDATE
    // PUT /api/v1/trips/{tripId}/destinations/{destinationId}
    // ---------------------------------------------------------

    @PutMapping("/{destinationId}")
    fun update(
        @PathVariable("tripId") tripId: UUID,
        @PathVariable("destinationId") destinationId: UUID,
        @RequestBody request: UpdateDestinationRequest,
        @RequestHeader(
            value = "Authorization",
            required = false
        ) authorizationHeader: String?
    ): Destination =
        service.updateDestination(
            tripId,
            destinationId,
            accountService.getAuthenticatedUserIdFromAuthorization(
                authorizationHeader
            ),
            request
        )

    // ---------------------------------------------------------
    // DELETE
    // DELETE /api/v1/trips/{tripId}/destinations/{destinationId}
    // ---------------------------------------------------------

    @DeleteMapping("/{destinationId}")
    fun delete(
        @PathVariable("tripId") tripId: UUID,
        @PathVariable("destinationId") destinationId: UUID,
        @RequestHeader(
            value = "Authorization",
            required = false
        ) authorizationHeader: String?
    ): ResponseEntity<Void> {

        service.deleteDestination(
            tripId,
            destinationId,
            accountService.getAuthenticatedUserIdFromAuthorization(
                authorizationHeader
            )
        )

        return ResponseEntity.noContent().build()
    }
}