import React from "react";
import styled from "styled-components";
import Avatar from "./Avatar";

const ParticipantsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
`;

const ParticipantItem = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;

  padding: 10px 12px;
  border-radius: 10px;

  background-color: var(--surface);
  border: 1px solid var(--border);
`;

const ParticipantInfo = styled.div`
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
`;

const ParticipantName = styled.span`
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
`;

const ParticipantStatus = styled.span`
  margin-top: 3px;
  color: var(--text-2);
  font-size: 12px;
`;

const ParticipantBadge = styled.span`
  padding: 4px 8px;
  border-radius: 6px;

  background-color: var(--primary-soft);
  color: var(--text);

  font-size: 11px;
  font-weight: 600;
`;

const Participants = ({ participants = [] }) => {
  return (
    <ParticipantsContainer>
      {participants.map((participant, index) => (
        <ParticipantItem key={participant.id || index}>
          <Avatar src={participant.avatar} name={participant.name} size={40} />

          <ParticipantInfo>
            <ParticipantName>{participant.name}</ParticipantName>

            {participant.status && (
              <ParticipantStatus>{participant.status}</ParticipantStatus>
            )}
          </ParticipantInfo>

          {participant.isHost && <ParticipantBadge>방장</ParticipantBadge>}
        </ParticipantItem>
      ))}
    </ParticipantsContainer>
  );
};

export default Participants;
