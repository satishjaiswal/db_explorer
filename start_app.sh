#!/bin/bash

echo "🚀 Starting PostgreSQL Data Explorer"
echo "======================================"

# Check if postgres16 container is running
if ! docker ps | grep -q postgres16; then
    echo "⚠️  PostgreSQL container 'postgres16' is not running."
    echo "Starting postgres16 container..."
    docker start postgres16
    
    # Wait for PostgreSQL to be ready
    echo "⏳ Waiting for PostgreSQL to be ready..."
    sleep 5
    
    # Check if it's healthy
    if docker ps | grep -q postgres16; then
        echo "✅ PostgreSQL container is now running"
    else
        echo "❌ Failed to start PostgreSQL container"
        echo "Please ensure your postgres16 container exists and can be started"
        exit 1
    fi
else
    echo "✅ PostgreSQL container 'postgres16' is already running"
fi

# Check if we're in development or production mode
MODE=${1:-dev}

if [ "$MODE" = "prod" ]; then
    echo "🏭 Starting in PRODUCTION mode..."
    docker-compose --profile prod up -d
    echo ""
    echo "🎉 Application started successfully!"
    echo "   Frontend: http://localhost"
    echo "   Backend API: http://localhost:8000"
    echo "   API Documentation: http://localhost:8000/docs"
else
    echo "🛠️  Starting in DEVELOPMENT mode..."
    docker-compose --profile dev up -d
    echo ""
    echo "🎉 Application started successfully!"
    echo "   Frontend: http://localhost:3000"
    echo "   Backend API: http://localhost:8000"
    echo "   API Documentation: http://localhost:8000/docs"
fi

echo ""
echo "📊 Container Status:"
docker-compose ps

echo ""
echo "🔍 To test the setup, run: python test_setup.py"
echo "🛑 To stop the application, run: docker-compose down"
