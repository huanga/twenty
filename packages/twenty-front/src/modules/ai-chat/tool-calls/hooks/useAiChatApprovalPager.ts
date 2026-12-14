import { useReducedMotion } from 'framer-motion';
import { useCallback, useContext, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { AiChatApprovalPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatApprovalPagerContext';
import { type AiChatLeavingCard } from '@/ai-chat/tool-calls/types/AiChatLeavingCard';
import { getAiChatLeavingCard } from '@/ai-chat/tool-calls/utils/getAiChatLeavingCard';

export const useAiChatApprovalPager = ({
  onIndexChange,
  activeCardId,
}: {
  onIndexChange: (index: number) => void;
  activeCardId: string | undefined;
}) => {
  const [leavingCard, setLeavingCard] = useState<AiChatLeavingCard>();
  const shouldReduceMotion = useReducedMotion();
  const composerPager = useContext(AiChatApprovalPagerContext);

  const selectCard = (index: number) => {
    if (
      isDefined(composerPager) &&
      isDefined(activeCardId) &&
      !shouldReduceMotion
    ) {
      const now = performance.now();

      setLeavingCard((previous) =>
        getAiChatLeavingCard({ previous, activeCardId, now }),
      );
    }

    onIndexChange(index);
  };

  const clearLeavingCard = useCallback(() => setLeavingCard(undefined), []);

  const pagerProps = {
    onIndexChange: selectCard,
    isFocusableAtBoundary: isDefined(composerPager),
    orientation: composerPager?.isCompact === false ? 'vertical' : 'horizontal',
  } as const;

  return {
    pagerProps,
    leavingCardId: leavingCard?.id,
    clearLeavingCard,
  };
};
