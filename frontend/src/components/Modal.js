import React from "react";
import styled from "styled-components";
import PanelCorners from "./pagedesign/PanelCorners";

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
  position: relative;
  isolation: isolate;

  width: ${({ $width }) => $width || "100%"};
  max-width: ${({ $maxWidth }) => $maxWidth || "420px"};
  max-height: ${({ $maxHeight }) => $maxHeight || "85vh"};
  overflow-y: auto;

  padding: 24px;

  background:
    var(--texture),
    linear-gradient(145deg, var(--surface-2), var(--surface) 40%, var(--bg));

  color: var(--text);

  border: 1px solid var(--border-strong);
  border-radius: 12px;

  box-shadow:
    inset 0 0 0 2px var(--bg),
    inset 0 0 0 3px var(--border-strong),
    inset 0 0 0 5px var(--surface),
    inset 0 0 40px var(--shadow),
    0 5px 15px var(--shadow);
`;

const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
  position: relative;
  z-index: 1;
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

const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  width,
  maxWidth,
  maxHeight,
}) => {
  if (!isOpen) return null;

  return (
    <Overlay onClick={onClose}>
      <ModalContainer
        $width={width}
        $maxWidth={maxWidth}
        $maxHeight={maxHeight}
        onClick={(e) => e.stopPropagation()}
      >
        <PanelCorners size={35} />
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
