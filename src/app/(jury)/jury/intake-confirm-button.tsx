'use client';

import { useEffect, useRef } from 'react';
import { buttonClass } from './jury-controls';
import styles from './jury.module.css';

/** Confirms the intake the user already typed. Does not add or change submitted fields. */
export function IntakeConfirmButton() {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const onSubmit = (event: SubmitEvent) => {
      const data = new FormData(form);
      const start = String(data.get('periodStart') ?? '');
      const end = String(data.get('periodEnd') ?? '');
      const included = data.getAll('metricName').map(String).filter((name) => String(data.get(`availability:${name}`) ?? '') !== '').length;
      const accepted = window.confirm(`심사 근거를 저장합니다.\n기간: ${start} ~ ${end}\n포함 항목: ${included}개\n이 화면에서 저장 내용을 수정하는 버튼은 없어요. 저장할까요?`);
      if (!accepted) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    form.addEventListener('submit', onSubmit);
    return () => form.removeEventListener('submit', onSubmit);
  }, []);
  return (
    <button ref={ref} className={buttonClass('primary', 'lg', styles.intakeSubmit)} type="submit">
      심사 근거 만들기
    </button>
  );
}
