package com.example.trip_advisor_api.dto

import java.time.OffsetDateTime

data class UpdateActivityRequest(
    val title: String,
    val scheduledAt: OffsetDateTime? = null
)
