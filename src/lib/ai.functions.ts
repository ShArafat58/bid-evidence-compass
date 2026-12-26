import { createServerFn } from "@tanstack/react-start";
import { aiInput, askModel } from "./ai.server";

/** The only server function. It receives bid text after the user consents and returns validated agent output. */
export const askAi = createServerFn({ method: "POST" })
  .inputValidator((d) => aiInput.parse(d))
  .handler(async ({ data }) => askModel(data));
