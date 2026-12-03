package com.example.trip_advisor_api.repository

import com.example.trip_advisor_api.model.Activity
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface ActivityRepository : JpaRepository<Activity, UUID> {
    fun findByDestinationId(destinationId: UUID): List<Activity>
    fun existsByDestinationId(destinationId: UUID): Boolean
}