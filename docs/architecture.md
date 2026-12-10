# Architecture

## System Context

The trip advisor system lets users discover and manage their trips, destinations,
activities, and account profile. The React Native/Expo web application acts as
the primary user interface. Supabase provides authentication and profile storage,
while the Spring Boot API owns trip-planning domain operations and account deletion.
PostgreSQL stores the application data.

```mermaid
flowchart LR
    User["Trip planner<br/>[Person]<br/>Creates trips and shares public itineraries"]

    subgraph System["Legally Distinct Trip Advisor"]
        Web["Web application<br/>[Container: React Native / Expo]<br/>Trip planning UI and session management"]
        API["Trip Advisor API<br/>[Container: Kotlin / Spring Boot]<br/>Trip, destination, activity, and account operations"]
        Database["Application database<br/>[Container: Supabase PostgreSQL]<br/>Trips, destinations, activities, and profiles"]
    end

    Supabase["Supabase Auth<br/>[External system]<br/>OAuth sessions and user identities"]
    Google["Google<br/>[External identity provider]<br/>Google account sign-in"]
    GitHub["GitHub<br/>[External identity provider]<br/>GitHub account sign-in"]

    User -->|"Uses"| Web
    Web -->|"OAuth via browser"| Supabase
    Supabase -->|"Google OAuth"| Google
    Supabase -->|"GitHub OAuth"| GitHub
    Web -->|"Reads/writes profiles and sessions<br/>HTTPS / Supabase client"| Database
    Web -->|"Creates, reads, updates, and deletes trips etc.<br/>HTTPS / JSON / Bearer JWT"| API
    API -->|"Validates access tokens and deletes auth users<br/>HTTPS / Supabase Auth Admin API"| Supabase
    API -->|"Reads/writes domain and profile data<br/>JDBC / PostgreSQL"| Database
```

## Container Diagram

The deployed local and containerized shape consists of two application containers
and managed external infrastructure:

- **Web** is the Expo application, exposed on port `8081`. It uses the Supabase
  JavaScript client for OAuth, session state, and profile CRUD.
- **API** is the Spring Boot Kotlin service, exposed on port `8080`. It exposes
  REST endpoints for trips, destinations, activities, and account removal.
- **Database** is hosted by Supabase. The API connects directly through a pooled
  PostgreSQL JDBC connection; the web application uses the Supabase API to access
  profile data.
- **Supabase Auth** is the identity and token issuer. The API verifies an incoming
  Bearer token by calling Supabase and uses the service-role key only for account
  deletion.
- **Google** and **GitHub** are OAuth identity providers delegated to Supabase.

```mermaid
flowchart TB
    User["Trip planner<br/>[Person]"]

    subgraph Runtime["Docker / local runtime"]
        Web["Web container<br/>[Container: React Native / Expo]<br/>Screens, routing, OAuth callback handling,<br/>Supabase session and API client"]
        API["API container<br/>[Container: Kotlin / Spring Boot]<br/>REST controllers, domain services,<br/>repositories, and account deletion"]
    end

    Supabase["Supabase Auth and API<br/>[External SaaS]<br/>OAuth, JWT issuance, user lookup,<br/>admin account deletion, profile API"]
    Database[("PostgreSQL database<br/>[Container: Supabase managed PostgreSQL]<br/>profiles, trips, destinations, activities")]
    Google["Google OAuth<br/>[External identity provider]"]
    GitHub["GitHub OAuth<br/>[External identity provider]"]

    User -->|"Browses and signs in"| Web
    Web -->|"Supabase OAuth redirect/callback"| Supabase
    Supabase -->|"Federates sign-in"| Google
    Supabase -->|"Federates sign-in"| GitHub
    Web -->|"Profile queries and updates<br/>Supabase SDK / HTTPS"| Supabase
    Supabase -->|"Stores profile rows"| Database

    Web -->|"REST requests with Bearer JWT<br/>/api/v1/trips, /destinations, /activities, /account"| API
    API -->|"GET /auth/v1/user to validate token<br/>DELETE /auth/v1/admin/users/:id for account removal"| Supabase
    API -->|"JDBC over TLS / PostgreSQL<br/>TripRepository, DestinationRepository,<br/>ActivityRepository, native account cleanup"| Database
```

## Runtime Relationships

| From | To | Purpose | Protocol / format |
|---|---|---|---|
| Web | Supabase Auth | Start Google or GitHub OAuth, exchange the callback, and retain the access/refresh session | HTTPS / OAuth 2.0 and Supabase SDK |
| Web | Supabase Database API | Read and update the signed-in user's `profiles` row | HTTPS / Supabase JS / JSON |
| Web | API | Perform trip, destination, activity, and account operations | HTTPS / JSON, `Authorization: Bearer` |
| API | Supabase Auth | Resolve a Bearer token to the current user ID and delete a user during account removal | HTTPS / REST |
| API | PostgreSQL | Persist domain entities and remove all user-owned application data | JDBC / PostgreSQL |
| Google | Supabase Auth | Authenticate a Google identity and return it to the OAuth callback | HTTPS / OAuth 2.0 |
| GitHub | Supabase Auth | Authenticate a GitHub identity and return it to the OAuth callback | HTTPS / OAuth 2.0 |

## Authentication and Authorization

1. The web app sends the user to Supabase Auth through one of the configured
   Google or GitHub OAuth providers.
2. Supabase completes the provider flow and establishes a Supabase session.
3. The web app obtains the Supabase access token and sends it as a Bearer token
   to protected API endpoints.
4. The API calls `GET /auth/v1/user` with that token and the configured service
   key to obtain the authenticated UUID.
5. API services use the UUID for owner-scoped trip and destination operations.
6. Public trip, destination, and activity reads do not require a Bearer token.