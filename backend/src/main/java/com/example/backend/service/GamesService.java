package com.example.backend.service;

import com.example.backend.dto.GamesReqDto;
import com.example.backend.entity.Games;
import com.example.backend.repository.GamesRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class GamesService {

    private final GamesRepository gamesRepository;

    @Transactional
    public Games createGame(GamesReqDto dto) {
        Games game = Games.builder()
                .title(dto.title().trim())
                .problem(dto.problem().trim())
                .truth(dto.truth().trim())
                .sourceFile(dto.sourceFile())
                .build();

        return gamesRepository.save(game);
    }
}