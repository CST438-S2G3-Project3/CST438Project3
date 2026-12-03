package com.example.trip_advisor_api.controller

import com.example.trip_advisor_api.service.AccountService
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.RequestHeader
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/v1/account")
class AccountController(
    private val accountService: AccountService
) {
    @DeleteMapping
    fun removeAccount(
        @RequestHeader(
            value = "Authorization",
            required = false
        )
        authorizationHeader: String?
    ): ResponseEntity<Void> {
        accountService.removeAccount(authorizationHeader)
        return ResponseEntity.noContent().build()
    }
}