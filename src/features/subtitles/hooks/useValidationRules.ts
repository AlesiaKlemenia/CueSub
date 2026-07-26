import { Dispatch, SetStateAction, useRef, useState } from "react";

import { ValidationRulesConfig } from "@/types";

export interface UseValidationRulesReturn {
  validationConfig: ValidationRulesConfig;
  setValidationConfig: Dispatch<SetStateAction<ValidationRulesConfig>>;
  checkRuleWasEnabled: () => boolean;
}

export function useValidationRules(): UseValidationRulesReturn {
  const [validationConfig, setValidationConfig] = useState<ValidationRulesConfig>({
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: false,
  });

  const prevConfigRef = useRef<ValidationRulesConfig>(validationConfig);

  const checkRuleWasEnabled = (): boolean => {
    const enabled =
      (validationConfig.uppercaseOnly && !prevConfigRef.current.uppercaseOnly) ||
      (validationConfig.containsTags && !prevConfigRef.current.containsTags) ||
      (validationConfig.sovetRomantica && !prevConfigRef.current.sovetRomantica);
    prevConfigRef.current = validationConfig;
    return enabled;
  };

  return {
    validationConfig,
    setValidationConfig,
    checkRuleWasEnabled,
  };
}
