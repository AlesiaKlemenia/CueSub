import { Dispatch, SetStateAction, useRef, useState } from "react";

import { ValidationRulesConfig } from "@/types";

export interface UseValidationRulesReturn {
  validationConfig: ValidationRulesConfig;
  setValidationConfig: Dispatch<SetStateAction<ValidationRulesConfig>>;
  checkRuleConfigChanged: () => boolean;
}

export function useValidationRules(): UseValidationRulesReturn {
  const [validationConfig, setValidationConfig] = useState<ValidationRulesConfig>({
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: false,
  });

  const prevConfigRef = useRef<ValidationRulesConfig>(validationConfig);

  const checkRuleConfigChanged = (): boolean => {
    const changed =
      validationConfig.uppercaseOnly !== prevConfigRef.current.uppercaseOnly ||
      validationConfig.containsTags !== prevConfigRef.current.containsTags ||
      validationConfig.sovetRomantica !== prevConfigRef.current.sovetRomantica;
    prevConfigRef.current = validationConfig;
    return changed;
  };

  return {
    validationConfig,
    setValidationConfig,
    checkRuleConfigChanged,
  };
}
