package com.example.trip_advisor_api.config

import org.springframework.context.annotation.Configuration
import org.springframework.web.servlet.config.annotation.CorsRegistry
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer

@Configuration
class WebConfig : WebMvcConfigurer {

    override fun addCorsMappings(registry: CorsRegistry) {
        val frontendOrigin = System.getenv("FRONTEND_ORIGIN") ?: "http://localhost:8081"

        registry.addMapping("/api/**").allowedOrigins("http://localhost:8081", frontendOrigin).allowedMethods(
            "GET",
            "POST",
            "PUT",
            "DELETE",
            "OPTIONS"
        ).allowedHeaders("*")
    }
}
