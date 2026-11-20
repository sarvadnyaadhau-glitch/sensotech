import express, { Request, Response } from "express";
import { db } from "@workspace/db";
import { and, asc, desc, eq, gte, lte } from "drizzle-orm";

const sensorDataRouter = express.Router();

sensorDataRouter.get("/", async (req: Request, res: Response) => {
  const { farmId } = req.query;

  try {
    const readings = await db.query.sensorReadings.findMany({
      where: (fields) =>
        eq(fields.sensorPath, `/farm/${farmId}/sensorData`),
      orderBy: (fields) => [desc(fields.measuredAt)],
      limit: 100,
    });

    res.json({ readings });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /sensor-data/history - with period filters (7d, 15d, 30d, custom)
 */
sensorDataRouter.get("/history", async (req: Request, res: Response) => {
  const { farmId, period, startDate, endDate } = req.query;

  try {
    if (period === "custom" && (!startDate || !endDate)) {
      res.status(400).json({
        error: "startDate and endDate are required for custom period",
      });
      return;
    }

    const now = new Date();

    const readings = await db.query.sensorReadings.findMany({
      where: (fields) => {
        const whereClause = [
          eq(fields.sensorPath, `/farm/${farmId}/sensorData`),
        ];

        if (period === "7d") {
          const sevenDaysAgo = new Date(now);
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          whereClause.push(gte(fields.measuredAt, sevenDaysAgo));
        } else if (period === "15d") {
          const fifteenDaysAgo = new Date(now);
          fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);
          whereClause.push(gte(fields.measuredAt, fifteenDaysAgo));
        } else if (period === "30d") {
          const thirtyDaysAgo = new Date(now);
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          whereClause.push(gte(fields.measuredAt, thirtyDaysAgo));
        } else if (period === "custom" && startDate && endDate) {
          whereClause.push(
            gte(fields.measuredAt, new Date(startDate as string)),
          );
          whereClause.push(
            lte(fields.measuredAt, new Date(endDate as string)),
          );
        }

        return and(...whereClause);
      },
      orderBy: (fields) => [desc(fields.measuredAt)],
      limit: 200,
    });

    res.json({ readings });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /sensor-data/statistics - with period filters (7d, 15d, 30d)
 */
sensorDataRouter.get("/statistics", async (req: Request, res: Response) => {
  const { farmId, period } = req.query;

  try {
    const now = new Date();

    const readings = await db.query.sensorReadings.findMany({
      where: (fields) => {
        const whereClause = [
          eq(fields.sensorPath, `/farm/${farmId}/sensorData`),
        ];

        if (period === "7d") {
          const sevenDaysAgo = new Date(now);
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          whereClause.push(gte(fields.measuredAt, sevenDaysAgo));
        } else if (period === "15d") {
          const fifteenDaysAgo = new Date(now);
          fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);
          whereClause.push(gte(fields.measuredAt, fifteenDaysAgo));
        } else if (period === "30d") {
          const thirtyDaysAgo = new Date(now);
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          whereClause.push(gte(fields.measuredAt, thirtyDaysAgo));
        }

        return and(...whereClause);
      },
    });

    if (readings.length === 0) {
      res.json({ statistics: null });
      return;
    }

    // Calculate statistics for each metric
    const metrics = [
      "nitrogen",
      "phosphorus",
      "potassium",
      "moisture",
      "temperature",
      "ph",
      "ec",
    ];

    const statistics: Record<string, any> = {};

    for (const metric of metrics) {
      const values = readings
        .map((r: any) => r[metric] as number)
        .filter((v: any) => v != null && !isNaN(v));

      if (values.length === 0) {
        statistics[metric] = {
          average: null,
          minimum: null,
          maximum: null,
          latest: null,
          count: 0,
        };
        continue;
      }

      values.sort((a: number, b: number) => a - b);

      statistics[metric] = {
        average:
          values.reduce((sum: number, v: number) => sum + v, 0) /
          values.length,
        minimum: values[0],
        maximum: values[values.length - 1],
        latest: values[values.length - 1],
        count: values.length,
      };
    }

    res.json({ statistics });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /sensor-data/trends - with period filters (7d, 15d, 30d)
 *
 * Returns trend direction for each metric comparing first half vs second half of the period.
 */
sensorDataRouter.get("/trends", async (req: Request, res: Response) => {
  const { farmId, period } = req.query;

  try {
    const now = new Date();

    const readings = await db.query.sensorReadings.findMany({
      where: (fields) => {
        const whereClause = [
          eq(fields.sensorPath, `/farm/${farmId}/sensorData`),
        ];

        if (period === "7d") {
          const sevenDaysAgo = new Date(now);
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          whereClause.push(gte(fields.measuredAt, sevenDaysAgo));
        } else if (period === "15d") {
          const fifteenDaysAgo = new Date(now);
          fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);
          whereClause.push(gte(fields.measuredAt, fifteenDaysAgo));
        } else if (period === "30d") {
          const thirtyDaysAgo = new Date(now);
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          whereClause.push(gte(fields.measuredAt, thirtyDaysAgo));
        }

        return and(...whereClause);
      },
      orderBy: (fields) => [asc(fields.measuredAt)],
    });

    if (readings.length < 2) {
      res.json({ trends: null });
      return;
    }

    // Calculate trends by comparing first half vs second half
    const mid = Math.floor(readings.length / 2);
    const firstHalf = readings.slice(0, mid);
    const secondHalf = readings.slice(mid);

    const metrics = [
      "nitrogen",
      "phosphorus",
      "potassium",
      "moisture",
      "temperature",
      "ph",
      "ec",
    ];

    const trends: Record<
      string,
      {
        direction: string;
        changePercent: number;
        firstAvg: number;
        secondAvg: number;
      }
    > = {};

    const getTrend = (first: number[], second: number[]) => {
      if (first.length === 0 || second.length === 0) {
        return {
          direction: "Insufficient data",
          changePercent: 0,
          firstAvg: 0,
          secondAvg: 0,
        };
      }

      const firstAvg =
        first.reduce((a: number, b: number) => a + b, 0) / first.length;

      const secondAvg =
        second.reduce((a: number, b: number) => a + b, 0) / second.length;

      const change = ((secondAvg - firstAvg) / firstAvg) * 100;

      const direction =
        change > 5 ? "Increasing" : change < -5 ? "Decreasing" : "Stable";

      return {
        direction,
        changePercent: Math.round(Math.abs(change) * 100) / 100,
        firstAvg: Math.round(firstAvg * 100) / 100,
        secondAvg: Math.round(secondAvg * 100) / 100,
      };
    };

    for (const metric of metrics) {
      const firstValues = firstHalf
        .map((r: any) => r[metric] as number)
        .filter((v: any) => v != null && !isNaN(v));

      const secondValues = secondHalf
        .map((r: any) => r[metric] as number)
        .filter((v: any) => v != null && !isNaN(v));

      trends[metric] = getTrend(firstValues, secondValues);
    }

    res.json({ trends });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});

export { sensorDataRouter };