import styled from "styled-components";

/* 모달(창) 안에서 쓰는 공통 스타일
   모달은 페이지의 Wrapper 밖에 그려지므로, 모달 안의 스타일은 여기에 적는다
   사용법: <Modal> 바로 안쪽을 <ModalStyles> 로 감싸기 */
const ModalStyles = styled.div`
  /* 창 전체 */
  .modal-stack {
    display: flex;
    flex-direction: column;
    gap: 22px;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 20px;
    width: 100%;
    margin-top: 12px;
  }

  .modal-footer > button {
    min-width: 110px;
    flex: 0 0 auto;
  }

  /* 입력칸 */
  .modal-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .modal-field > label,
  .modal-field > .field-label {
    font-size: 16px;
    font-weight: 550;
  }

  .modal-select {
    width: 20%;

    padding: 0 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background-color: var(--surface);
    color: var(--text);
    font-family: inherit;
    font-size: 14px;
    cursor: pointer;
  }

  .modal-select,
  .modal-field input[type="text"] {
    height: 46px;
  }

  .modal-select:focus {
    outline: 2px solid var(--primary);
    outline-offset: 1px;
  }

  .modal-select option {
    background-color: var(--surface);
    color: var(--text);
  }

  .modal-inline-check {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    cursor: pointer;
  }

  .modal-error {
    margin: 0;
    font-size: 12px;
    color: var(--danger);
  }

  /* PDF 첨부 */
  .pdf-drop-zone {
    box-sizing: border-box;
    display: flex;
    flex: 0 0 300px;
    width: 100%;
    height: 300px;
    min-height: 300px;

    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 15px;

    padding: 24px;
    border: 2px dashed var(--border-strong);
    border-radius: 12px;
    background: var(--surface-2);
    color: var(--text-2);
    text-align: center;
    cursor: pointer;
    transition: 0.2s ease;
  }

  .pdf-drop-zone:hover,
  .pdf-drop-zone.dragging {
    border-color: var(--accent);
    background: var(--primary-soft);
  }

  .pdf-drop-zone .pdf-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border: 1px solid var(--border-strong);
    border-radius: 10px;
    color: var(--text);
    font-size: 13px;
    font-weight: 700;
  }

  .pdf-drop-zone strong {
    color: var(--text);
    font-size: 16px;
    line-height: 1.5;
  }

  .pdf-drop-zone span {
    font-size: 13px;
    line-height: 1.6;
  }

  .pdf-drop-zone .pdf-limit {
    padding: 5px 12px;
    border-radius: 20px;
    background: var(--surface);
    color: var(--text-2);
    font-size: 12px;
  }

  /* 상세 보기 */
  .detail-meta {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border-soft);
    font-size: 12px;
    color: var(--text-2);
  }

  .detail-content {
    margin: 0;
    padding: 12px;
    border: 1px solid var(--border-soft);
    border-radius: 8px;
    background: var(--bg);
    white-space: pre-wrap;
    line-height: 1.7;
    font-size: 14px;
    max-height: 220px;
    overflow-y: auto;
  }

  .detail-pdf-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface-2);
  }

  .pdf-meta {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .pdf-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    font-weight: 600;
  }

  .pdf-size {
    font-size: 11px;
    color: var(--text-2);
  }

  .detail-pdf-actions {
    display: flex;
    gap: 8px;
    flex-shrink: 0;
  }

  .detail-link {
    padding: 5px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
    color: var(--text);
    font-size: 12px;
    font-weight: 600;
    text-decoration: none;
  }
`;

export default ModalStyles;
