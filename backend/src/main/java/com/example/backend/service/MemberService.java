package com.example.backend.service;

import com.example.backend.dto.MemberResDto;
import com.example.backend.dto.UpdateProfileReqDto;
import com.example.backend.entity.Member;
import com.example.backend.entity.MemberPhoto;
import com.example.backend.exception.CustomException;
import com.example.backend.repository.ChatRoomParticipantRepository;
import com.example.backend.repository.ChatRoomRepository;
import com.example.backend.repository.MemberRepository;
import com.example.backend.repository.MemberPhotoRepository;
import com.example.backend.security.SecurityUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.sql.SQLException;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional
public class MemberService {

    private static final Pattern EDGE_SPACES = Pattern.compile("^[\\s\\p{Z}\\uFEFF]+|[\\s\\p{Z}\\uFEFF]+$");

    private final MemberRepository memberRepository;
    private final MemberPhotoRepository photos;
    private final ChatRoomRepository rooms;
    private final ChatRoomParticipantRepository participants;

    @Transactional(readOnly = true)
    public MemberResDto getMemberInfo() {
        Member member = memberRepository.findById(SecurityUtil.currentMemberId())
                .orElseThrow(this::memberNotFound);
        return toResponse(member);
    }

    @Transactional(readOnly = true)
    public Optional<byte[]> getPhoto() {
        return photos.findById(SecurityUtil.currentMemberId()).map(MemberPhoto::getPhoto);
    }

    public MemberResDto updateMemberInfo(UpdateProfileReqDto dto, MultipartFile photo, boolean removePhoto) {
        if (photo != null && removePhoto) {
            throw new CustomException("INVALID_PHOTO", "사진을 등록하거나 기본 이미지 사용을 선택해 주세요.");
        }
        byte[] png = photo == null ? null : ProfilePhotoCodec.toPng(photo);
        Member member = memberRepository.findForUpdateById(SecurityUtil.currentMemberId())
                .orElseThrow(this::memberNotFound);
        String oldUserId = member.getUserId();
        saveProfile(member, dto.userId(), dto.nickname());

        // 채팅방은 로그인 아이디를 저장하므로 회원 정보와 같은 트랜잭션에서 변경한다.
        if (!oldUserId.equals(member.getUserId())) {
            rooms.renameOwner(oldUserId, member.getUserId());
            participants.renameParticipant(oldUserId, member.getUserId());
        }

        // 사진만 변경하는 경우에도 동일한 회원 잠금 및 저장 트랜잭션을 사용한다.
        if (removePhoto) {
            photos.deleteById(member.getId());
        } else if (png != null) {
            MemberPhoto image = photos.findById(member.getId()).orElseGet(() -> new MemberPhoto(member));
            image.replace(png);
            photos.save(image);
        }
        return toResponse(member);
    }

    // 회원가입과 마이페이지에서 같은 규칙을 적용한다.
    void saveProfile(Member member, String rawUserId, String rawNickname) {
        String userId = trim(rawUserId);
        String nickname = trim(rawNickname);
        if (userId.isBlank() || userId.length() > 50) {
            throw new CustomException("INVALID_USER_ID", "아이디는 1~50자로 입력해 주세요.");
        }
        if (nickname.length() < 2 || nickname.length() > 10) {
            throw new CustomException("INVALID_NICKNAME", "닉네임은 2~10자로 입력해 주세요.");
        }

        Long id = member.getId();
        if (id == null ? memberRepository.existsByUserId(userId)
                : memberRepository.existsByUserIdAndIdNot(userId, id)) {
            throw duplicateUserId();
        }
        if (id == null ? memberRepository.existsByNickname(nickname)
                : memberRepository.existsByNicknameAndIdNot(nickname, id)) {
            throw duplicateNickname();
        }

        member.updateProfile(userId, nickname);
        try {
            memberRepository.saveAndFlush(member);
        } catch (DataIntegrityViolationException ex) {
            // 사전 검사 이후 동시에 같은 값이 저장된 경우에도 DB의 UNIQUE 제약으로 차단한다.
            if (ex.getMostSpecificCause() instanceof SQLException sql
                    && (sql.getErrorCode() == 1062 || "23505".equals(sql.getSQLState()))) {
                if (sql.getMessage().toLowerCase(Locale.ROOT).contains("uk_member_nickname")) {
                    throw duplicateNickname();
                }
                throw duplicateUserId();
            }
            throw ex;
        }
    }

    private String trim(String value) {
        return value == null ? "" : EDGE_SPACES.matcher(value).replaceAll("");
    }

    private MemberResDto toResponse(Member member) {
        MemberResDto dto = new MemberResDto();
        dto.setId(member.getId());
        dto.setUserId(member.getUserId());
        dto.setNickname(member.getNickname());
        return dto;
    }

    private CustomException duplicateUserId() {
        return new CustomException(HttpStatus.CONFLICT, "DUPLICATE_USER_ID", "이미 사용 중인 아이디예요.");
    }

    private CustomException duplicateNickname() {
        return new CustomException(HttpStatus.CONFLICT, "DUPLICATE_NICKNAME", "이미 사용 중인 닉네임이에요.");
    }

    private CustomException memberNotFound() {
        return new CustomException(HttpStatus.UNAUTHORIZED, "MEMBER_NOT_FOUND", "다시 로그인해 주세요.");
    }

}
