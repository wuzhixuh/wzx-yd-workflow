import type { Response } from "express";
import { ZodError } from "zod";

export function sendError(res: Response, error: unknown) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: error.flatten(),
    });
  }

  if (error instanceof Error) {
    return res.status(400).json({
      error: "BAD_REQUEST",
      message: error.message,
    });
  }

  return res.status(500).json({
    error: "INTERNAL_ERROR",
    message: "Unexpected server error",
  });
}
