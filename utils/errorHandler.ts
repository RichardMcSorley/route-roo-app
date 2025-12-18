import { Alert, Platform } from "react-native";

export class AppError extends Error {
  constructor(
    message: string,
    public userMessage?: string,
    public code?: string
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function handleError(error: unknown, context?: string) {
  console.error(`Error in ${context}:`, error);

  let userMessage = "Something went wrong. Please try again.";

  if (error instanceof AppError) {
    userMessage = error.userMessage || error.message;
  } else if (error instanceof Error) {
    // Map common errors to user-friendly messages
    if (error.message.includes("Network") || error.message.includes("network")) {
      userMessage = "Network error. Please check your connection.";
    } else if (error.message.includes("Not authenticated")) {
      userMessage = "Please sign in to continue.";
    } else if (error.message.includes("Unauthorized") || error.message.includes("unauthorized")) {
      userMessage = "You don't have permission to do this.";
    } else if (error.message.includes("not found") || error.message.includes("Not found")) {
      userMessage = "The requested item was not found.";
    } else if (error.message.includes("timeout") || error.message.includes("Timeout")) {
      userMessage = "Request timed out. Please try again.";
    }
  }

  if (Platform.OS === "web") {
    window.alert(userMessage);
  } else {
    Alert.alert("Error", userMessage);
  }
}

export async function isOnline(): Promise<boolean> {
  try {
    const response = await fetch("https://www.google.com/", {
      method: "HEAD",
      mode: "no-cors",
    });
    return true;
  } catch {
    return false;
  }
}
