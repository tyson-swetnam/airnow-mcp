# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MCP (Model Context Protocol) server that provides tools for querying the AirNow API for air quality data. The server exposes 6 tools for current observations, historical data, and forecasts by zip code or coordinates.

## Build Commands

```bash
npm run build      # Compile TypeScript to dist/
node dist/index.js # Run the MCP server
```

## Architecture

- **Single-file MCP server** (`src/index.ts`): Uses `@modelcontextprotocol/sdk` with stdio transport
- **Input validation**: Zod schemas for all tool parameters
- **API client**: Direct fetch calls to `https://www.airnowapi.org/aq/`
- **Environment**: API key loaded from `AIRNOW_API_KEY` env var

## MCP Tools

| Tool | Endpoint |
|------|----------|
| `get_current_aqi_by_zip` | `/observation/zipCode/current/` |
| `get_current_aqi_by_coords` | `/observation/latLong/current/` |
| `get_historical_aqi_by_zip` | `/observation/zipCode/historical/` |
| `get_historical_aqi_by_coords` | `/observation/latLong/historical/` |
| `get_forecast_by_zip` | `/forecast/zipCode/` |
| `get_forecast_by_coords` | `/forecast/latLong/` |

## AirNow API Notes

- Historical date format: `YYYY-MM-DDTHH-0000`
- Coordinates require `distance` param (search radius in miles, default 25)
- Response parameters: `O3`/`OZONE`, `PM2.5`, `PM10`
- AQI categories: 1=Good, 2=Moderate, 3=Unhealthy for Sensitive, 4=Unhealthy, 5=Very Unhealthy, 6=Hazardous

## Testing

Test zip codes: 85721 (Tucson), 90001 (LA), 10001 (NYC)

## Git Workflow

**After every successful prompt completion**, commit the changes:

```bash
git add .
git commit -m "descriptive message of what was changed"
```

This ensures we can revert to previously working code and inspect the commit history to understand what changed and when.
