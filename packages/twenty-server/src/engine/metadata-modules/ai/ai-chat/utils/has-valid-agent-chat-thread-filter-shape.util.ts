import { isArray } from '@sniptt/guards';
import { isEmptyObject, isPlainObject } from 'twenty-shared/utils';

export const hasValidAgentChatThreadFilterShape = (
  filter: unknown,
): boolean => {
  if (!isPlainObject(filter)) {
    return false;
  }

  return Object.entries(filter).every(([key, condition]) => {
    if (key === 'and' || key === 'or') {
      return (
        isArray(condition) &&
        condition.every(hasValidAgentChatThreadFilterShape)
      );
    }

    if (key === 'not') {
      return hasValidAgentChatThreadFilterShape(condition);
    }

    return isPlainObject(condition) && !isEmptyObject(condition);
  });
};
