import React from "react";
import styled from "styled-components";

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1000;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 20px;
  background-color: rgba(0, 0, 0, 0.6);
`;

const ModalContainer = styled.div`
  width: 100%;
  max-width: 420px;
  max-height: 85vh;
  overflow-y: auto;

  padding: 24px;

  background-color: var(--surface);
  color: var(--text);

  border: 1px solid var(--border);
  border-radius: 16px;
  box-shadow: 0 8px 30px var(--shadow);
`;

const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
`;

const ModalTitle = styled.h2`
  margin: 0;
  font-size: 20px;
  color: var(--text);
`;

const CloseButton = styled.button`
  border: none;
  background: none;
  color: var(--text-2);

  font-size: 24px;
  cursor: pointer;

  &:hover {
    color: var(--primary-hover);
  }
`;

const ModalBody = styled.div`
  color: var(--text);
`;

const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <Overlay onClick={onClose}>
      <ModalContainer onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <ModalTitle>{title}</ModalTitle>

          <CloseButton type="button" onClick={onClose} aria-label="모달 닫기">
            ×
          </CloseButton>
        </ModalHeader>

        <ModalBody>{children}</ModalBody>
      </ModalContainer>
    </Overlay>
  );
};

export default Modal;
