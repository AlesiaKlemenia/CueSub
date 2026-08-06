import { Dispatch, SetStateAction, useState } from "react";

import { ValidationRulesConfig } from "@/types";

export interface UseValidationRulesReturn {
  validationConfig: ValidationRulesConfig;
  setValidationConfig: Dispatch<SetStateAction<ValidationRulesConfig>>;
}

export function useValidationRules(): UseValidationRulesReturn {
  const [validationConfig, setValidationConfig] = useState<ValidationRulesConfig>({
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: false,
  });

  return {
    validationConfig,
    setValidationConfig,
  };
}
