# AirNow MCP Server - Implementation Plan

## Overview

Build an MCP (Model Context Protocol) server that provides tools to query the AirNow API for air quality data.

## API Configuration

- **Base URL:** `https://www.airnowapi.org/aq/`
- **API Key:** `3EE4284B-0062-4560-B571-DBF029E964BE`
- **Authentication:** Query parameter `API_KEY`
- **Response Format:** JSON (`format=application/json`)

## API Endpoints to Implement

### 1. Current Observations by Zip Code
- **Path:** `/observation/zipCode/current/`
- **Parameters:**
  - `zipCode` (required): 5-digit US zip code
  - `format`: `application/json`
  - `API_KEY`: API key
- **MCP Tool Name:** `get_current_aqi_by_zip`

### 2. Current Observations by Latitude/Longitude
- **Path:** `/observation/latLong/current/`
- **Parameters:**
  - `latitude` (required): Decimal latitude
  - `longitude` (required): Decimal longitude
  - `distance` (optional): Search radius in miles (default 25)
  - `format`: `application/json`
  - `API_KEY`: API key
- **MCP Tool Name:** `get_current_aqi_by_coords`

### 3. Historical Observations by Zip Code
- **Path:** `/observation/zipCode/historical/`
- **Parameters:**
  - `zipCode` (required): 5-digit US zip code
  - `date` (required): Format `YYYY-MM-DDTHH-0000`
  - `format`: `application/json`
  - `API_KEY`: API key
- **MCP Tool Name:** `get_historical_aqi_by_zip`

### 4. Historical Observations by Latitude/Longitude
- **Path:** `/observation/latLong/historical/`
- **Parameters:**
  - `latitude` (required): Decimal latitude
  - `longitude` (required): Decimal longitude
  - `date` (required): Format `YYYY-MM-DDTHH-0000`
  - `distance` (optional): Search radius in miles
  - `format`: `application/json`
  - `API_KEY`: API key
- **MCP Tool Name:** `get_historical_aqi_by_coords`

### 5. Forecast by Zip Code
- **Path:** `/forecast/zipCode/`
- **Parameters:**
  - `zipCode` (required): 5-digit US zip code
  - `date` (optional): Forecast date `YYYY-MM-DD`
  - `format`: `application/json`
  - `API_KEY`: API key
- **MCP Tool Name:** `get_forecast_by_zip`

### 6. Forecast by Latitude/Longitude
- **Path:** `/forecast/latLong/`
- **Parameters:**
  - `latitude` (required): Decimal latitude
  - `longitude` (required): Decimal longitude
  - `distance` (optional): Search radius in miles
  - `date` (optional): Forecast date `YYYY-MM-DD`
  - `format`: `application/json`
  - `API_KEY`: API key
- **MCP Tool Name:** `get_forecast_by_coords`

## Response Schemas

### Observation Response
```json
{
  "DateObserved": "2025-12-02",
  "HourObserved": 13,
  "LocalTimeZone": "MST",
  "ReportingArea": "Tucson",
  "StateCode": "AZ",
  "Latitude": 32.222,
  "Longitude": -110.9265,
  "ParameterName": "O3",
  "AQI": 39,
  "Category": {
    "Number": 1,
    "Name": "Good"
  }
}
```

### Forecast Response
```json
{
  "DateIssue": "2025-12-02",
  "DateForecast": "2025-12-02",
  "ReportingArea": "Tucson",
  "StateCode": "AZ",
  "Latitude": 32.222,
  "Longitude": -110.9265,
  "ParameterName": "O3",
  "AQI": 41,
  "Category": {
    "Number": 1,
    "Name": "Good"
  },
  "ActionDay": false,
  "Discussion": "Air quality forecast discussion text..."
}
```

### AQI Categories
| Number | Name | AQI Range |
|--------|------|-----------|
| 1 | Good | 0-50 |
| 2 | Moderate | 51-100 |
| 3 | Unhealthy for Sensitive Groups | 101-150 |
| 4 | Unhealthy | 151-200 |
| 5 | Very Unhealthy | 201-300 |
| 6 | Hazardous | 301-500 |

### Parameter Names
- `O3` / `OZONE` - Ozone
- `PM2.5` - Fine particulate matter
- `PM10` - Coarse particulate matter

## Project Structure

```
airnow-mcp/
├── package.json
├── tsconfig.json
├── src/
│   └── index.ts          # Main MCP server implementation
├── .env                   # API key (gitignored)
└── PLAN.md               # This file
```

## Implementation Steps

### Step 1: Initialize Project
```bash
npm init -y
npm install @modelcontextprotocol/sdk zod
npm install -D typescript @types/node
npx tsc --init
```

### Step 2: Configure TypeScript
- Target: ES2022
- Module: NodeNext
- Output: dist/

### Step 3: Create MCP Server
1. Import MCP SDK and create server instance
2. Define Zod schemas for input validation
3. Implement tool handlers for each endpoint
4. Add error handling for API failures
5. Configure stdio transport

### Step 4: Environment Variables
- `AIRNOW_API_KEY` - Store API key securely
- Load via process.env or dotenv

### Step 5: Build and Test
```bash
npm run build
node dist/index.js
```

### Step 6: Configure in Claude Desktop
Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:
```json
{
  "mcpServers": {
    "airnow": {
      "command": "node",
      "args": ["/Users/tswetnam/Desktop/airnow-mcp/dist/index.js"],
      "env": {
        "AIRNOW_API_KEY": "3EE4284B-0062-4560-B571-DBF029E964BE"
      }
    }
  }
}
```

## Tool Descriptions for MCP

### get_current_aqi_by_zip
Get current air quality index (AQI) observations for a US zip code. Returns readings for ozone (O3), fine particulate matter (PM2.5), and coarse particulate matter (PM10).

### get_current_aqi_by_coords
Get current AQI observations for a geographic location specified by latitude and longitude. Optionally specify search radius in miles.

### get_historical_aqi_by_zip
Get historical AQI observations for a specific date and time at a US zip code.

### get_historical_aqi_by_coords
Get historical AQI observations for a specific date and time at geographic coordinates.

### get_forecast_by_zip
Get air quality forecast for a US zip code. Returns multi-day predictions with AQI values and category forecasts.

### get_forecast_by_coords
Get air quality forecast for geographic coordinates. Returns multi-day predictions with optional discussion text.

## Error Handling

- Invalid zip code: Return descriptive error
- Invalid coordinates: Validate latitude (-90 to 90) and longitude (-180 to 180)
- API errors: Catch and return meaningful error messages
- Empty responses: Handle cases where no data is available for location

## Testing Locations

| Location | Zip | Latitude | Longitude |
|----------|-----|----------|-----------|
| Tucson, AZ | 85721 | 32.222 | -110.9265 |
| Los Angeles, CA | 90001 | 33.9425 | -118.2551 |
| New York, NY | 10001 | 40.7484 | -73.9967 |
