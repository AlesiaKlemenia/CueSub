import "@testing-library/jest-dom";

import { TextDecoder as NodeTextDecoder, TextEncoder as NodeTextEncoder } from "util";

if (typeof global.TextEncoder === "undefined") {
  global.TextEncoder = NodeTextEncoder;
}

if (typeof global.TextDecoder === "undefined") {
  global.TextDecoder = NodeTextDecoder as unknown as typeof TextDecoder;
}
