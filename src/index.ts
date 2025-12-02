#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// API Configuration
const BASE_URL = "https://www.airnowapi.org/aq";
const API_KEY = process.env.AIRNOW_API_KEY;

if (!API_KEY) {
  console.error("Error: AIRNOW_API_KEY environment variable is required");
  process.exit(1);
}

// Create MCP server
const server = new McpServer({
  name: "airnow",
  version: "1.0.0",
});

// Helper function to make API requests
async function fetchAirNow(
  endpoint: string,
  params: Record<string, string | number>
): Promise<unknown> {
  const url = new URL(`${BASE_URL}${endpoint}`);
  url.searchParams.set("format", "application/json");
  url.searchParams.set("API_KEY", API_KEY!);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`AirNow API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data;
}

// Input schemas
const zipCodeSchema = z.object({
  zipCode: z.string().regex(/^\d{5}$/, "Must be a 5-digit US zip code"),
});

const coordsSchema = z.object({
  latitude: z.number().min(-90).max(90).describe("Latitude (-90 to 90)"),
  longitude: z.number().min(-180).max(180).describe("Longitude (-180 to 180)"),
  distance: z.number().positive().optional().default(25).describe("Search radius in miles (default 25)"),
});

const historicalDateSchema = z.object({
  date: z.string().regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}-0000$/,
    "Date must be in format YYYY-MM-DDTHH-0000"
  ).describe("Historical date in format YYYY-MM-DDTHH-0000"),
});

const forecastDateSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in format YYYY-MM-DD").optional()
    .describe("Forecast date in format YYYY-MM-DD (optional)"),
});

// Register tools

// 1. Current AQI by Zip Code
server.tool(
  "get_current_aqi_by_zip",
  "Get current air quality index (AQI) observations for a US zip code. Returns readings for ozone (O3), fine particulate matter (PM2.5), and coarse particulate matter (PM10).",
  zipCodeSchema.shape,
  async ({ zipCode }) => {
    try {
      const data = await fetchAirNow("/observation/zipCode/current/", { zipCode });
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: `Error: ${error instanceof Error ? error.message : String(error)}` }],
        isError: true,
      };
    }
  }
);

// 2. Current AQI by Coordinates
server.tool(
  "get_current_aqi_by_coords",
  "Get current AQI observations for a geographic location specified by latitude and longitude. Optionally specify search radius in miles.",
  coordsSchema.shape,
  async ({ latitude, longitude, distance }) => {
    try {
      const data = await fetchAirNow("/observation/latLong/current/", {
        latitude,
        longitude,
        distance: distance ?? 25,
      });
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: `Error: ${error instanceof Error ? error.message : String(error)}` }],
        isError: true,
      };
    }
  }
);

// 3. Historical AQI by Zip Code
server.tool(
  "get_historical_aqi_by_zip",
  "Get historical AQI observations for a specific date and time at a US zip code. Date format: YYYY-MM-DDTHH-0000",
  { ...zipCodeSchema.shape, ...historicalDateSchema.shape },
  async ({ zipCode, date }) => {
    try {
      const data = await fetchAirNow("/observation/zipCode/historical/", { zipCode, date });
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: `Error: ${error instanceof Error ? error.message : String(error)}` }],
        isError: true,
      };
    }
  }
);

// 4. Historical AQI by Coordinates
server.tool(
  "get_historical_aqi_by_coords",
  "Get historical AQI observations for a specific date and time at geographic coordinates. Date format: YYYY-MM-DDTHH-0000",
  { ...coordsSchema.shape, ...historicalDateSchema.shape },
  async ({ latitude, longitude, distance, date }) => {
    try {
      const data = await fetchAirNow("/observation/latLong/historical/", {
        latitude,
        longitude,
        distance: distance ?? 25,
        date,
      });
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: `Error: ${error instanceof Error ? error.message : String(error)}` }],
        isError: true,
      };
    }
  }
);

// 5. Forecast by Zip Code
server.tool(
  "get_forecast_by_zip",
  "Get air quality forecast for a US zip code. Returns multi-day predictions with AQI values and category forecasts.",
  { ...zipCodeSchema.shape, ...forecastDateSchema.shape },
  async ({ zipCode, date }) => {
    try {
      const params: Record<string, string | number> = { zipCode };
      if (date) params.date = date;
      const data = await fetchAirNow("/forecast/zipCode/", params);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: `Error: ${error instanceof Error ? error.message : String(error)}` }],
        isError: true,
      };
    }
  }
);

// 6. Forecast by Coordinates
server.tool(
  "get_forecast_by_coords",
  "Get air quality forecast for geographic coordinates. Returns multi-day predictions with optional discussion text.",
  { ...coordsSchema.shape, ...forecastDateSchema.shape },
  async ({ latitude, longitude, distance, date }) => {
    try {
      const params: Record<string, string | number> = {
        latitude,
        longitude,
        distance: distance ?? 25,
      };
      if (date) params.date = date;
      const data = await fetchAirNow("/forecast/latLong/", params);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: `Error: ${error instanceof Error ? error.message : String(error)}` }],
        isError: true,
      };
    }
  }
);

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("AirNow MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
