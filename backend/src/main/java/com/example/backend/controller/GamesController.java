package com.example.backend.controller;

import com.example.backend.dto.GamesReqDto;
import com.example.backend.entity.Games;
import com.example.backend.service.GamesService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/games/turtle-soup")
@RequiredArgsConstructor
public class GamesController {

    private final GamesService gameService;

    @PostMapping
    public ResponseEntity<Games> createGame(
            @Valid @RequestBody GamesReqDto dto
    ) {
        Games saved = gameService.createGame(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}