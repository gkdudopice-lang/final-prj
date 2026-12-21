package com.example.backend;

import com.example.backend.dto.TokenDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import tools.jackson.databind.json.JsonMapper;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.http.MediaType.IMAGE_PNG;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class MemberPhotoTest {
    private static final String PROFILE = "/auth/mypage";
    private static final String PHOTO = PROFILE + "/photo";
    private static final String PASSWORD = "TestOnly123!";

    @Autowired MockMvc mvc;
    @Autowired JsonMapper json;

    @Test
    void allPhotoOperationsRequireAuthentication() throws Exception {
        mvc.perform(get(PHOTO)).andExpect(status().isUnauthorized());
        mvc.perform(update("anonymous", "비회원", photo(image("png"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void oneSaveChangesProfileAndPhotoAndKeepsThemWithTheSameMember() throws Exception {
        String owner = register("photoowner", "사진주인");
        mvc.perform(get(PHOTO).header(AUTHORIZATION, owner)).andExpect(status().isNoContent());
        // 아이디는 그대로, 닉네임과 사진을 한 번에 저장
        mvc.perform(update("photoowner", "새사진", photo(image("png"))).header(AUTHORIZATION, owner))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.userId").value("photoowner"))
                .andExpect(jsonPath("$.nickname").value("새사진"));
        // 아이디 변경은 사진과 함께 보내도 거부
        mvc.perform(update("renamedowner", "새사진", photo(image("png"))).header(AUTHORIZATION, owner))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("USER_ID_IMMUTABLE"));
        // 다른 회원에게는 내 사진이 보이지 않음
        String other = register("otherowner", "다른사람");
        mvc.perform(get(PHOTO).header(AUTHORIZATION, other)).andExpect(status().isNoContent());
        // 다시 로그인해도 같은 회원의 사진
        String again = login("photoowner");
        expectPhoto(again);

        mvc.perform(multipart(HttpMethod.PUT, PROFILE).header(AUTHORIZATION, again)
                        .param("userId", "photoowner").param("nickname", "사진삭제").param("removePhoto", "true"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.nickname").value("사진삭제"));
        mvc.perform(get(PHOTO).header(AUTHORIZATION, again)).andExpect(status().isNoContent());
    }

    @Test
    void duplicateNicknameAndInvalidPhotosLeaveAllFieldsIntact() throws Exception {
        String owner = register("photoeditor", "사진편집");
        register("phototaken", "예약별명");
        byte[] png = image("png");
        mvc.perform(update("photoeditor", "사진편집", photo(png)).header(AUTHORIZATION, owner))
                .andExpect(status().isOk());

        mvc.perform(multipart(HttpMethod.PUT, PROFILE).header(AUTHORIZATION, owner)
                        .param("userId", "photoeditor").param("nickname", "예약별명").param("removePhoto", "true"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("DUPLICATE_NICKNAME"));
        mvc.perform(update("photoeditor", "오류별명", photo(Arrays.copyOf(png, 16)))
                        .header(AUTHORIZATION, owner))
                .andExpect(status().isBadRequest());
        mvc.perform(update("photoeditor", "오류별명", photo(Arrays.copyOf(png, 1024 * 1024 + 1)))
                        .header(AUTHORIZATION, owner))
                .andExpect(status().is(413));
        mvc.perform(get(PROFILE).header(AUTHORIZATION, owner)).andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value("photoeditor")).andExpect(jsonPath("$.nickname").value("사진편집"));
        expectPhoto(owner);
    }

    @Test
    void jpegIsServedAsPng() throws Exception {
        String owner = register("jpegowner", "사진작가");
        var jpeg = new MockMultipartFile("photo", "photo.jpg", "image/jpeg", image("jpeg"));
        mvc.perform(update("jpegowner", "사진작가", jpeg).header(AUTHORIZATION, owner))
                .andExpect(status().isOk());
        mvc.perform(get(PHOTO).header(AUTHORIZATION, owner))
                .andExpect(status().isOk()).andExpect(content().contentType(IMAGE_PNG));
    }

    private MockMultipartHttpServletRequestBuilder update(String userId, String nickname, MockMultipartFile file) {
        return multipart(HttpMethod.PUT, PROFILE).file(file).param("userId", userId).param("nickname", nickname);
    }

    private String register(String userId, String nickname) throws Exception {
        mvc.perform(post("/auth/signup").contentType(APPLICATION_JSON)
                        .content(json.writeValueAsBytes(Map.of("userId", userId, "nickname", nickname, "pwd", PASSWORD))))
                .andExpect(status().isOk());
        return login(userId);
    }

    private String login(String userId) throws Exception {
        byte[] response = mvc.perform(post("/auth/login").contentType(APPLICATION_JSON)
                        .content(json.writeValueAsBytes(Map.of("userId", userId, "pwd", PASSWORD))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        return "Bearer " + json.readValue(response, TokenDto.class).accessToken();
    }

    private byte[] image(String format) throws IOException {
        BufferedImage image = new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB);
        image.setRGB(0, 0, 0x336699);
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(image, format, bytes);
        return bytes.toByteArray();
    }

    private MockMultipartFile photo(byte[] png) {
        return new MockMultipartFile("photo", "photo.png", "image/png", png);
    }

    private void expectPhoto(String bearer) throws Exception {
        byte[] bytes = mvc.perform(get(PHOTO).header(AUTHORIZATION, bearer)).andExpect(status().isOk())
                .andExpect(content().contentType(IMAGE_PNG)).andReturn().getResponse().getContentAsByteArray();
        BufferedImage restored = ImageIO.read(new ByteArrayInputStream(bytes));
        assertThat(restored.getRGB(0, 0)).isEqualTo(0xff336699);
    }
}
