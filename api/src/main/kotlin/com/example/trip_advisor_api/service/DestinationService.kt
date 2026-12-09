package com.example.trip_advisor_api.service

import com.example.trip_advisor_api.dto.CreateDestinationRequest
import com.example.trip_advisor_api.dto.UpdateDestinationRequest
import com.example.trip_advisor_api.model.Destination
import com.example.trip_advisor_api.repository.ActivityRepository
import com.example.trip_advisor_api.repository.DestinationRepository
import com.example.trip_advisor_api.repository.TripRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import java.util.UUID

/**
 * Manages destinations belonging to trips.
 *
 * Public destination reads are allowed for community itinerary viewing.
 * Mutating operations and owner-specific reads require a verified owner.
 */
@Service
class DestinationService(
    private val tripRepository: TripRepository,
    private val destinationRepository: DestinationRepository,
    private val activityRepository: ActivityRepository
) {

    // ---------------------------------------------------------
    // CREATE
    // ---------------------------------------------------------

    /**
     * Creates a destination after validating its details
     * and verifying that the caller owns the trip.
     */
    @Transactional
    fun createDestination(
        tripId: UUID,
        signedInUserId: UUID,
        request: CreateDestinationRequest
    ): Destination {

        val name = requiredText(
            request.name,
            "Name"
        )

        val location = requiredText(
            request.location,
            "Location"
        )

        requireOwnedTrip(
            tripId,
            signedInUserId
        )

        return destinationRepository.save(
            Destination(
                tripId = tripId,
                name = name,
                location = location
            )
        )
    }

    // ---------------------------------------------------------
    // PUBLIC READ
    // ---------------------------------------------------------

    /**
     * Returns destinations for a publicly viewable trip itinerary.
     *
     * Authentication is intentionally not required here because
     * community trips and their itineraries can be viewed publicly.
     *
     * The trip must still exist.
     */
    @Transactional(readOnly = true)
    fun listPublicDestinations(
        tripId: UUID
    ): List<Destination> {

        requireTripExists(tripId)

        return destinationRepository
            .findAllByTripIdOrderByCreatedAtAscIdAsc(
                tripId
            )
    }

    // ---------------------------------------------------------
    // AUTHENTICATED OWNER READ
    // ---------------------------------------------------------

    /**
     * Returns the owner's destinations ordered by
     * creation time and ID.
     */
    @Transactional(readOnly = true)
    fun listDestinations(
        tripId: UUID,
        signedInUserId: UUID
    ): List<Destination> {

        requireOwnedTrip(
            tripId,
            signedInUserId
        )

        return destinationRepository
            .findAllByTripIdOrderByCreatedAtAscIdAsc(
                tripId
            )
    }

    // ---------------------------------------------------------
    // UPDATE
    // ---------------------------------------------------------

    /**
     * Replaces editable details while preserving the ID,
     * trip, and creation timestamp.
     */
    @Transactional
    fun updateDestination(
        tripId: UUID,
        destinationId: UUID,
        signedInUserId: UUID,
        request: UpdateDestinationRequest
    ): Destination {

        val name = requiredText(
            request.name,
            "Name"
        )

        val location = requiredText(
            request.location,
            "Location"
        )

        requireOwnedTrip(
            tripId,
            signedInUserId
        )

        val destination =
            requireDestinationForUpdate(
                tripId,
                destinationId
            )

        return destinationRepository.save(
            destination.copy(
                name = name,
                location = location
            )
        )
    }

    // ---------------------------------------------------------
    // DELETE
    // ---------------------------------------------------------

    /**
     * Deletes an owned destination only when
     * it has no activities.
     */
    @Transactional
    fun deleteDestination(
        tripId: UUID,
        destinationId: UUID,
        signedInUserId: UUID
    ) {

        requireOwnedTrip(
            tripId,
            signedInUserId
        )

        val destination =
            requireDestinationForUpdate(
                tripId,
                destinationId
            )

        if (
            activityRepository.existsByDestinationId(
                destinationId
            )
        ) {
            throw ResponseStatusException(
                HttpStatus.CONFLICT,
                "Remove this destination's activities before deleting it"
            )
        }

        destinationRepository.delete(
            destination
        )

        destinationRepository.flush()
    }

    // ---------------------------------------------------------
    // VALIDATION
    // ---------------------------------------------------------

    private fun requiredText(
        value: String?,
        field: String
    ): String =
        value
            ?.trim()
            ?.takeIf { it.isNotEmpty() }
            ?: throw ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "$field is required"
            )

    // ---------------------------------------------------------
    // TRIP EXISTENCE
    // ---------------------------------------------------------

    /**
     * Public reads only need to verify that the requested
     * trip actually exists.
     */
    private fun requireTripExists(
        tripId: UUID
    ) {

        val trip =
            tripRepository
                .findById(tripId)
                .orElse(null)

        if (trip == null) {
            throw ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Trip not found"
            )
        }
    }

    // ---------------------------------------------------------
    // OWNERSHIP
    // ---------------------------------------------------------

    /**
     * Authenticated management operations require the
     * signed-in user to own the requested trip.
     */
    private fun requireOwnedTrip(
        tripId: UUID,
        signedInUserId: UUID
    ) {

        val trip =
            tripRepository
                .findById(tripId)
                .orElse(null)

        if (
            trip == null ||
            trip.userId != signedInUserId
        ) {
            throw ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Trip not found"
            )
        }
    }

    // ---------------------------------------------------------
    // DESTINATION LOOKUP
    // ---------------------------------------------------------

    private fun requireDestinationForUpdate(
        tripId: UUID,
        destinationId: UUID
    ): Destination {

        val destination =
            destinationRepository
                .findForUpdate(destinationId)

        if (
            destination == null ||
            destination.tripId != tripId
        ) {
            throw ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Destination not found"
            )
        }

        return destination
    }
}