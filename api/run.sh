#!/usr/bin/env bash

set -e

# Get the directory containing this script (/api)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# The .env file is one directory above /api
ENV_FILE="$SCRIPT_DIR/../.env"

# Make sure .env exists
if [ ! -f "$ENV_FILE" ]; then
    echo "Error: .env file not found at:"
    echo "$ENV_FILE"
    echo ""
    echo "Create one from .env.example first."
    exit 1
fi

echo "Loading environment variables from .env..."

# Export variables loaded from .env
set -a
source "$ENV_FILE"
set +a

# Check all environment variables required by application.yaml
REQUIRED_VARS=(
    "SUPABASE_DB_USER"
    "SUPABASE_DB_PASSWORD"
    "SUPABASE_URL"
    "SUPABASE_SERVICE_ROLE_KEY"
)

MISSING_VARS=()

for VAR_NAME in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!VAR_NAME:-}" ]; then
        MISSING_VARS+=("$VAR_NAME")
    fi
done

# Stop before starting Spring Boot if anything is missing
if [ ${#MISSING_VARS[@]} -ne 0 ]; then
    echo ""
    echo "Error: Missing required environment variables in .env:"

    for VAR_NAME in "${MISSING_VARS[@]}"; do
        echo "  - $VAR_NAME"
    done

    echo ""
    echo "Check your root .env file and try again."
    exit 1
fi

echo "Environment loaded."
echo "Starting Spring Boot..."

# Always run Gradle from the api directory
cd "$SCRIPT_DIR"

exec ./gradlew bootRun