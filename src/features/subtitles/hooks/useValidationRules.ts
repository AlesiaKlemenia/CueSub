import { DEFAULT_VALIDATION_CONFIG } from "@constants";
import { ValidationRulesConfig } from "@types";
import { Dispatch, SetStateAction, useState } from "react";

export interface UseValidationRulesReturn {
  validationConfig: ValidationRulesConfig;
  setValidationConfig: Dispatch<SetStateAction<ValidationRulesConfig>>;
}

export function useValidationRules(): UseValidationRulesReturn {
  const [validationConfig, setValidationConfig] =
    useState<ValidationRulesConfig>(DEFAULT_VALIDATION_CONFIG);

  return {
    validationConfig,
    setValidationConfig,
  };
}
