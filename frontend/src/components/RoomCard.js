import React from "react";
import styled from "styled-components";

const CardContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;

  width: 100%;
  padding: 18px;

  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;

  color: var(--text);
  cursor: pointer;

  transition:
    transform 0.2s ease,
    border-color 0.2s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: var(--primary);
  }
`;

const RoomHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
`;

const RoomTitle = styled.h3`
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  color: var(--text);
`;

const RoomStatus = styled.span`
  padding: 4px 8px;
  border-radius: 6px;

  background-color: var(--primary-soft);
  color: var(--text);

  font-size: 11px;
`;

const RoomDescription = styled.p`
  margin: 0;
  color: var(--text-2);
  font-size: 13px;
  line-height: 1.5;
`;

const RoomFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;

  color: var(--text-3);
  font-size: 12px;
`;

const RoomCard = ({
  title,
  description,
  participantCount = 0,
  maxParticipants,
  status = "대기 중",
  onClick,
}) => {
  return (
    <CardContainer
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      <RoomHeader>
        <RoomTitle>{title}</RoomTitle>
        <RoomStatus>{status}</RoomStatus>
      </RoomHeader>

      {description && <RoomDescription>{description}</RoomDescription>}

      <RoomFooter>
        <span>
          참여 인원 {participantCount}
          {maxParticipants != null && ` / ${maxParticipants}`}
        </span>
      </RoomFooter>
    </CardContainer>
  );
};

export default RoomCard;
