import React from "react";
import styled from "styled-components";
import Avatar from "./Avatar";

const ProfileContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;

  padding: 12px;
  background-color: var(--surface);
  border-radius: 10px;
`;

const ProfileInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
`;

const ProfileName = styled.span`
  color: var(--text);
  font-size: 15px;
  font-weight: 600;
`;

const ProfileDescription = styled.span`
  color: var(--text-2);
  font-size: 12px;
`;

const Profile = ({ src, name = "사용자", description, size = 48 }) => {
  return (
    <ProfileContainer>
      <Avatar src={src} name={name} size={size} />

      <ProfileInfo>
        <ProfileName>{name}</ProfileName>

        {description && <ProfileDescription>{description}</ProfileDescription>}
      </ProfileInfo>
    </ProfileContainer>
  );
};

export default Profile;
