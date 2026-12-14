'use client';

import { acknowledgeHumanReview } from './actions';
import { Button } from './jury-controls';

const CONFIRM: Record<string, string> = {
  ACCEPT: '확인 완료로 저장합니다. 이 선택은 후속 판단으로 남고, 이 화면에서 되돌리는 버튼은 없어요. 저장할까요?',
  VERIFY: '검증 필요로 저장합니다. 근거를 보완하는 개선 작업으로 이어질 수 있고, 이 화면에서 되돌리는 버튼은 없어요. 저장할까요?',
  REWORD: '수정 필요로 저장합니다. 표현을 고치는 개선 작업으로 이어질 수 있고, 이 화면에서 되돌리는 버튼은 없어요. 저장할까요?',
};

export function HumanChoiceForm({
  reviewId,
  choices,
  primaryFirst,
}: {
  reviewId: string;
  choices: readonly { code: string; label: string }[];
  primaryFirst: boolean;
}) {
  return (
    <form
      action={acknowledgeHumanReview}
      onSubmit={(event) => {
        const submitter = (event.nativeEvent as SubmitEvent).submitter;
        const code = submitter instanceof HTMLButtonElement ? submitter.value : '';
        const message = CONFIRM[code] ?? '이 선택을 저장하면 이 화면에서 되돌릴 수 없어요. 저장할까요?';
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      <input type="hidden" name="reviewId" value={reviewId} />
      {choices.map((choice, index) => (
        <Button variant={primaryFirst && index === 0 ? 'primary' : 'secondary'} key={choice.code} name="action" value={choice.code} type="submit">
          {choice.label}
        </Button>
      ))}
    </form>
  );
}
