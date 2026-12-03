package com.example.trip_advisor_api.dto

import java.time.LocalDate

data class CreateTripRequest(
    val name: String,
    val startDate: LocalDate? = null,
    val endDate: LocalDate? = null
)