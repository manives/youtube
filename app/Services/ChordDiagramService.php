<?php

namespace App\Services;

class ChordDiagramService
{
    public const SEMITONES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

    public const NOTE_NAMES_PT = [
        'C' => 'Dó', 'C#' => 'Dó#', 'Db' => 'Réb', 'D' => 'Ré', 'D#' => 'Ré#', 'Eb' => 'Mib',
        'E' => 'Mi', 'Fb' => 'Fáb', 'F' => 'Fá', 'F#' => 'Fá#', 'Gb' => 'Solb', 'G' => 'Sol',
        'G#' => 'Sol#', 'Ab' => 'Láb', 'A' => 'Lá', 'A#' => 'Lá#', 'Bb' => 'Sib', 'B' => 'Si', 'Cb' => 'Dób'
    ];

    public const FLAT_MAP = [
        'Db' => 'C#', 'Eb' => 'D#', 'Gb' => 'F#', 'Ab' => 'G#', 'Bb' => 'A#', 'Fb' => 'E', 'Cb' => 'B'
    ];

    public const NOTE_TO_SEMI = [
        'C' => 0, 'B#' => 0, 'C#' => 1, 'Db' => 1, 'D' => 2, 'D#' => 3, 'Eb' => 3, 'E' => 4, 'Fb' => 4,
        'F' => 5, 'E#' => 5, 'F#' => 6, 'Gb' => 6, 'G' => 7, 'G#' => 8, 'Ab' => 8, 'A' => 9, 'A#' => 10,
        'Bb' => 10, 'B' => 11, 'Cb' => 11
    ];

    public const STRINGS_MIDI = [40, 45, 50, 55, 59, 64]; // E2, A2, D3, G3, B3, E4
    public const UKE_STRINGS = [7, 0, 4, 9]; // G4, C4, E4, A4

    public const GUITAR_CHORD_DB = [
        // Acordes Maiores
        'C'    => ['frets' => [-1, 3, 2, 0, 1, 0], 'fingers' => [0, 3, 2, 0, 1, 0], 'baseFret' => 1],
        'C#'   => ['frets' => [-1, 4, 6, 6, 6, 4], 'fingers' => [0, 1, 2, 3, 4, 1], 'baseFret' => 4, 'barres' => [4]],
        'Db'   => ['frets' => [-1, 4, 6, 6, 6, 4], 'fingers' => [0, 1, 2, 3, 4, 1], 'baseFret' => 4, 'barres' => [4]],
        'D'    => ['frets' => [-1, -1, 0, 2, 3, 2], 'fingers' => [0, 0, 0, 1, 3, 2], 'baseFret' => 1],
        'D#'   => ['frets' => [-1, 6, 8, 8, 8, 6], 'fingers' => [0, 1, 2, 3, 4, 1], 'baseFret' => 6, 'barres' => [6]],
        'Eb'   => ['frets' => [-1, 6, 8, 8, 8, 6], 'fingers' => [0, 1, 2, 3, 4, 1], 'baseFret' => 6, 'barres' => [6]],
        'E'    => ['frets' => [0, 2, 2, 1, 0, 0], 'fingers' => [0, 2, 3, 1, 0, 0], 'baseFret' => 1],
        'F'    => ['frets' => [1, 3, 3, 2, 1, 1], 'fingers' => [1, 3, 4, 2, 1, 1], 'baseFret' => 1, 'barres' => [1]],
        'F#'   => ['frets' => [2, 4, 4, 3, 2, 2], 'fingers' => [1, 3, 4, 2, 1, 1], 'baseFret' => 2, 'barres' => [2]],
        'Gb'   => ['frets' => [2, 4, 4, 3, 2, 2], 'fingers' => [1, 3, 4, 2, 1, 1], 'baseFret' => 2, 'barres' => [2]],
        'G'    => ['frets' => [3, 2, 0, 0, 0, 3], 'fingers' => [2, 1, 0, 0, 0, 3], 'baseFret' => 1],
        'G#'   => ['frets' => [4, 6, 6, 5, 4, 4], 'fingers' => [1, 3, 4, 2, 1, 1], 'baseFret' => 4, 'barres' => [4]],
        'Ab'   => ['frets' => [4, 6, 6, 5, 4, 4], 'fingers' => [1, 3, 4, 2, 1, 1], 'baseFret' => 4, 'barres' => [4]],
        'A'    => ['frets' => [-1, 0, 2, 2, 2, 0], 'fingers' => [0, 0, 1, 2, 3, 0], 'baseFret' => 1],
        'A#'   => ['frets' => [-1, 1, 3, 3, 3, 1], 'fingers' => [0, 1, 2, 3, 4, 1], 'baseFret' => 1, 'barres' => [1]],
        'Bb'   => ['frets' => [-1, 1, 3, 3, 3, 1], 'fingers' => [0, 1, 2, 3, 4, 1], 'baseFret' => 1, 'barres' => [1]],
        'B'    => ['frets' => [-1, 2, 4, 4, 4, 2], 'fingers' => [0, 1, 2, 3, 4, 1], 'baseFret' => 2, 'barres' => [2]],

        // Acordes Menores
        'Cm'   => ['frets' => [-1, 3, 5, 5, 4, 3], 'fingers' => [0, 1, 3, 4, 2, 1], 'baseFret' => 3, 'barres' => [3]],
        'C#m'  => ['frets' => [-1, 4, 6, 6, 5, 4], 'fingers' => [0, 1, 3, 4, 2, 1], 'baseFret' => 4, 'barres' => [4]],
        'Dbm'  => ['frets' => [-1, 4, 6, 6, 5, 4], 'fingers' => [0, 1, 3, 4, 2, 1], 'baseFret' => 4, 'barres' => [4]],
        'Dm'   => ['frets' => [-1, -1, 0, 2, 3, 1], 'fingers' => [0, 0, 0, 2, 3, 1], 'baseFret' => 1],
        'D#m'  => ['frets' => [-1, 6, 8, 8, 7, 6], 'fingers' => [0, 1, 3, 4, 2, 1], 'baseFret' => 6, 'barres' => [6]],
        'Ebm'  => ['frets' => [-1, 6, 8, 8, 7, 6], 'fingers' => [0, 1, 3, 4, 2, 1], 'baseFret' => 6, 'barres' => [6]],
        'Em'   => ['frets' => [0, 2, 2, 0, 0, 0], 'fingers' => [0, 2, 3, 0, 0, 0], 'baseFret' => 1],
        'Fm'   => ['frets' => [1, 3, 3, 1, 1, 1], 'fingers' => [1, 3, 4, 1, 1, 1], 'baseFret' => 1, 'barres' => [1]],
        'F#m'  => ['frets' => [2, 4, 4, 2, 2, 2], 'fingers' => [1, 3, 4, 1, 1, 1], 'baseFret' => 2, 'barres' => [2]],
        'Gbm'  => ['frets' => [2, 4, 4, 2, 2, 2], 'fingers' => [1, 3, 4, 1, 1, 1], 'baseFret' => 2, 'barres' => [2]],
        'Gm'   => ['frets' => [3, 5, 5, 3, 3, 3], 'fingers' => [1, 3, 4, 1, 1, 1], 'baseFret' => 3, 'barres' => [3]],
        'G#m'  => ['frets' => [4, 6, 6, 4, 4, 4], 'fingers' => [1, 3, 4, 1, 1, 1], 'baseFret' => 4, 'barres' => [4]],
        'Abm'  => ['frets' => [4, 6, 6, 4, 4, 4], 'fingers' => [1, 3, 4, 1, 1, 1], 'baseFret' => 4, 'barres' => [4]],
        'Am'   => ['frets' => [-1, 0, 2, 2, 1, 0], 'fingers' => [0, 0, 2, 3, 1, 0], 'baseFret' => 1],
        'A#m'  => ['frets' => [-1, 1, 3, 3, 2, 1], 'fingers' => [0, 1, 3, 4, 2, 1], 'baseFret' => 1, 'barres' => [1]],
        'Bbm'  => ['frets' => [-1, 1, 3, 3, 2, 1], 'fingers' => [0, 1, 3, 4, 2, 1], 'baseFret' => 1, 'barres' => [1]],
        'Bm'   => ['frets' => [-1, 2, 4, 4, 3, 2], 'fingers' => [0, 1, 3, 4, 2, 1], 'baseFret' => 2, 'barres' => [2]],

        // Acordes Dominantes (7)
        'C7'   => ['frets' => [-1, 3, 2, 3, 1, 0], 'fingers' => [0, 3, 2, 4, 1, 0], 'baseFret' => 1],
        'C#7'  => ['frets' => [-1, 4, 6, 4, 6, 4], 'fingers' => [0, 1, 3, 1, 4, 1], 'baseFret' => 4, 'barres' => [4]],
        'Db7'  => ['frets' => [-1, 4, 6, 4, 6, 4], 'fingers' => [0, 1, 3, 1, 4, 1], 'baseFret' => 4, 'barres' => [4]],
        'D7'   => ['frets' => [-1, -1, 0, 2, 1, 2], 'fingers' => [0, 0, 0, 2, 1, 3], 'baseFret' => 1],
        'D#7'  => ['frets' => [-1, 6, 8, 6, 8, 6], 'fingers' => [0, 1, 3, 1, 4, 1], 'baseFret' => 6, 'barres' => [6]],
        'Eb7'  => ['frets' => [-1, 6, 8, 6, 8, 6], 'fingers' => [0, 1, 3, 1, 4, 1], 'baseFret' => 6, 'barres' => [6]],
        'E7'   => ['frets' => [0, 2, 0, 1, 0, 0], 'fingers' => [0, 2, 0, 1, 0, 0], 'baseFret' => 1],
        'F7'   => ['frets' => [1, 3, 1, 2, 1, 1], 'fingers' => [1, 3, 1, 2, 1, 1], 'baseFret' => 1, 'barres' => [1]],
        'F#7'  => ['frets' => [2, 4, 2, 3, 2, 2], 'fingers' => [1, 3, 1, 2, 1, 1], 'baseFret' => 2, 'barres' => [2]],
        'G7'   => ['frets' => [3, 2, 0, 0, 0, 1], 'fingers' => [3, 2, 0, 0, 0, 1], 'baseFret' => 1],
        'G#7'  => ['frets' => [4, 6, 4, 5, 4, 4], 'fingers' => [1, 3, 1, 2, 1, 1], 'baseFret' => 4, 'barres' => [4]],
        'Ab7'  => ['frets' => [4, 6, 4, 5, 4, 4], 'fingers' => [1, 3, 1, 2, 1, 1], 'baseFret' => 4, 'barres' => [4]],
        'A7'   => ['frets' => [-1, 0, 2, 0, 2, 0], 'fingers' => [0, 0, 2, 0, 3, 0], 'baseFret' => 1],
        'A#7'  => ['frets' => [-1, 1, 3, 1, 3, 1], 'fingers' => [0, 1, 3, 1, 4, 1], 'baseFret' => 1, 'barres' => [1]],
        'Bb7'  => ['frets' => [-1, 1, 3, 1, 3, 1], 'fingers' => [0, 1, 3, 1, 4, 1], 'baseFret' => 1, 'barres' => [1]],
        'B7'   => ['frets' => [-1, 2, 1, 2, 0, 2], 'fingers' => [0, 2, 1, 3, 0, 4], 'baseFret' => 1],

        // Acordes Menores com Sétima (m7)
        'Cm7'  => ['frets' => [-1, 3, 5, 3, 4, 3], 'fingers' => [0, 1, 3, 1, 2, 1], 'baseFret' => 3, 'barres' => [3]],
        'C#m7' => ['frets' => [-1, 4, 6, 4, 5, 4], 'fingers' => [0, 1, 3, 1, 2, 1], 'baseFret' => 4, 'barres' => [4]],
        'Dbm7' => ['frets' => [-1, 4, 6, 4, 5, 4], 'fingers' => [0, 1, 3, 1, 2, 1], 'baseFret' => 4, 'barres' => [4]],
        'Dm7'  => ['frets' => [-1, -1, 0, 2, 1, 1], 'fingers' => [0, 0, 0, 2, 1, 1], 'baseFret' => 1, 'barres' => [1]],
        'D#m7' => ['frets' => [-1, 6, 8, 6, 7, 6], 'fingers' => [0, 1, 3, 1, 2, 1], 'baseFret' => 6, 'barres' => [6]],
        'Ebm7' => ['frets' => [-1, 6, 8, 6, 7, 6], 'fingers' => [0, 1, 3, 1, 2, 1], 'baseFret' => 6, 'barres' => [6]],
        'Em7'  => ['frets' => [0, 2, 2, 0, 3, 0], 'fingers' => [0, 1, 2, 0, 4, 0], 'baseFret' => 1],
        'Fm7'  => ['frets' => [1, 3, 1, 1, 1, 1], 'fingers' => [1, 3, 1, 1, 1, 1], 'baseFret' => 1, 'barres' => [1]],
        'F#m7' => ['frets' => [2, 4, 2, 2, 2, 2], 'fingers' => [1, 3, 1, 1, 1, 1], 'baseFret' => 2, 'barres' => [2]],
        'Gbm7' => ['frets' => [2, 4, 2, 2, 2, 2], 'fingers' => [1, 3, 1, 1, 1, 1], 'baseFret' => 2, 'barres' => [2]],
        'Gm7'  => ['frets' => [3, 5, 3, 3, 3, 3], 'fingers' => [1, 3, 1, 1, 1, 1], 'baseFret' => 3, 'barres' => [3]],
        'G#m7' => ['frets' => [4, 6, 4, 4, 4, 4], 'fingers' => [1, 3, 1, 1, 1, 1], 'baseFret' => 4, 'barres' => [4]],
        'Abm7' => ['frets' => [4, 6, 4, 4, 4, 4], 'fingers' => [1, 3, 1, 1, 1, 1], 'baseFret' => 4, 'barres' => [4]],
        'Am7'  => ['frets' => [-1, 0, 2, 0, 1, 0], 'fingers' => [0, 0, 2, 0, 1, 0], 'baseFret' => 1],
        'A#m7' => ['frets' => [-1, 1, 3, 1, 2, 1], 'fingers' => [0, 1, 3, 1, 2, 1], 'baseFret' => 1, 'barres' => [1]],
        'Bbm7' => ['frets' => [-1, 1, 3, 1, 2, 1], 'fingers' => [0, 1, 3, 1, 2, 1], 'baseFret' => 1, 'barres' => [1]],
        'Bm7'  => ['frets' => [-1, 2, 4, 2, 3, 2], 'fingers' => [0, 1, 3, 1, 2, 1], 'baseFret' => 2, 'barres' => [2]],

        // Acordes com Sétima Maior (7M / maj7 / m7+)
        'C7M'   => ['frets' => [-1, 3, 2, 0, 0, 0], 'fingers' => [0, 3, 2, 0, 0, 0], 'baseFret' => 1],
        'Cmaj7' => ['frets' => [-1, 3, 2, 0, 0, 0], 'fingers' => [0, 3, 2, 0, 0, 0], 'baseFret' => 1],
        'D7M'   => ['frets' => [-1, -1, 0, 2, 2, 2], 'fingers' => [0, 0, 0, 1, 1, 1], 'baseFret' => 1, 'barres' => [2]],
        'Dmaj7' => ['frets' => [-1, -1, 0, 2, 2, 2], 'fingers' => [0, 0, 0, 1, 1, 1], 'baseFret' => 1, 'barres' => [2]],
        'E7M'   => ['frets' => [0, 2, 1, 1, 0, 0], 'fingers' => [0, 3, 1, 2, 0, 0], 'baseFret' => 1],
        'F7M'   => ['frets' => [-1, -1, 3, 2, 1, 0], 'fingers' => [0, 0, 3, 2, 1, 0], 'baseFret' => 1],
        'G7M'   => ['frets' => [3, 2, 0, 0, 0, 2], 'fingers' => [2, 1, 0, 0, 0, 3], 'baseFret' => 1],
        'A7M'   => ['frets' => [-1, 0, 2, 1, 2, 0], 'fingers' => [0, 0, 2, 1, 3, 0], 'baseFret' => 1],
        'Amaj7' => ['frets' => [-1, 0, 2, 1, 2, 0], 'fingers' => [0, 0, 2, 1, 3, 0], 'baseFret' => 1],
        'B7M'   => ['frets' => [-1, 2, 4, 3, 4, 2], 'fingers' => [0, 1, 3, 2, 4, 1], 'baseFret' => 2, 'barres' => [2]],
        'F#m7+' => ['frets' => [2, 4, 3, 2, 2, 2], 'fingers' => [1, 4, 2, 1, 1, 1], 'baseFret' => 2, 'barres' => [2]],

        // Diminutos
        'Cdim'  => ['frets' => [-1, 3, 4, 2, 4, -1], 'fingers' => [0, 2, 3, 1, 4, 0], 'baseFret' => 2],
        'C#dim' => ['frets' => [-1, 4, 5, 3, 5, -1], 'fingers' => [0, 2, 3, 1, 4, 0], 'baseFret' => 3],
        'Ddim'  => ['frets' => [-1, -1, 0, 1, 0, 1], 'fingers' => [0, 0, 0, 1, 0, 2], 'baseFret' => 1],
        'D#dim' => ['frets' => [-1, -1, 1, 2, 1, 2], 'fingers' => [0, 0, 1, 3, 2, 4], 'baseFret' => 1],
        'Edim'  => ['frets' => [-1, -1, 2, 3, 2, 3], 'fingers' => [0, 0, 1, 3, 2, 4], 'baseFret' => 2],
        'Fdim'  => ['frets' => [-1, -1, 3, 4, 3, 4], 'fingers' => [0, 0, 1, 3, 2, 4], 'baseFret' => 3],
        'F#dim' => ['frets' => [-1, -1, 1, 2, 1, 2], 'fingers' => [0, 0, 1, 3, 2, 4], 'baseFret' => 1],
        'Gdim'  => ['frets' => [-1, -1, 2, 3, 2, 3], 'fingers' => [0, 0, 1, 3, 2, 4], 'baseFret' => 2],
        'G#dim' => ['frets' => [-1, -1, 3, 4, 3, 4], 'fingers' => [0, 0, 1, 3, 2, 4], 'baseFret' => 3],
        'Adim'  => ['frets' => [-1, 0, 1, 2, 1, -1], 'fingers' => [0, 0, 1, 3, 2, 0], 'baseFret' => 1],
        'Bdim'  => ['frets' => [-1, 2, 3, 1, 3, -1], 'fingers' => [0, 2, 3, 1, 4, 0], 'baseFret' => 1],

        // Suspensos e 9
        'Csus4' => ['frets' => [-1, 3, 3, 0, 1, 1], 'fingers' => [0, 2, 3, 0, 1, 1], 'baseFret' => 1],
        'Dsus4' => ['frets' => [-1, -1, 0, 2, 3, 3], 'fingers' => [0, 0, 0, 1, 2, 4], 'baseFret' => 1],
        'Esus4' => ['frets' => [0, 2, 2, 2, 0, 0], 'fingers' => [0, 2, 3, 4, 0, 0], 'baseFret' => 1],
        'Asus4' => ['frets' => [-1, 0, 2, 2, 3, 0], 'fingers' => [0, 0, 1, 2, 3, 0], 'baseFret' => 1],
        'Gsus4' => ['frets' => [3, 3, 0, 0, 1, 3], 'fingers' => [2, 3, 0, 0, 1, 4], 'baseFret' => 1],
        'Dsus2' => ['frets' => [-1, -1, 0, 2, 3, 0], 'fingers' => [0, 0, 0, 1, 2, 0], 'baseFret' => 1],
        'Asus2' => ['frets' => [-1, 0, 2, 2, 0, 0], 'fingers' => [0, 0, 1, 2, 0, 0], 'baseFret' => 1],
        'Cadd9' => ['frets' => [-1, 3, 2, 0, 3, 0], 'fingers' => [0, 2, 1, 0, 3, 0], 'baseFret' => 1],
        'Dadd9' => ['frets' => [-1, -1, 0, 2, 5, 2], 'fingers' => [0, 0, 0, 1, 4, 2], 'baseFret' => 1],
        'G9'    => ['frets' => [3, 2, 0, 2, 0, 1], 'fingers' => [3, 2, 0, 4, 0, 1], 'baseFret' => 1],
        'A9'    => ['frets' => [-1, 0, 2, 4, 2, 0], 'fingers' => [0, 0, 1, 3, 2, 0], 'baseFret' => 1],

        // Inversões com Baixo Invertido
        'A/C#'  => ['frets' => [-1, 4, 2, 2, 2, 0], 'fingers' => [0, 4, 1, 2, 3, 0], 'baseFret' => 1],
        'D/F#'  => ['frets' => [2, 0, 0, 2, 3, 2], 'fingers' => [1, 0, 0, 2, 4, 3], 'baseFret' => 1],
        'E/G#'  => ['frets' => [4, -1, 2, 4, 5, -1], 'fingers' => [2, 0, 1, 3, 4, 0], 'baseFret' => 2],
        'G/B'   => ['frets' => [-1, 2, 0, 0, 0, 3], 'fingers' => [0, 1, 0, 0, 0, 3], 'baseFret' => 1],
        'C/E'   => ['frets' => [0, 3, 2, 0, 1, 0], 'fingers' => [0, 3, 2, 0, 1, 0], 'baseFret' => 1],
        'F/A'   => ['frets' => [-1, 0, 3, 2, 1, 1], 'fingers' => [0, 0, 4, 3, 1, 1], 'baseFret' => 1, 'barres' => [1]],
        'C/G'   => ['frets' => [3, 3, 2, 0, 1, 0], 'fingers' => [3, 4, 2, 0, 1, 0], 'baseFret' => 1],
        'Am/G'  => ['frets' => [3, 0, 2, 2, 1, 0], 'fingers' => [4, 0, 2, 3, 1, 0], 'baseFret' => 1],
    ];

    public const SPECIAL_GUITAR_SHAPES = [
        'Am(add9)(maj7)' => ['frets' => [-1, 0, 2, 1, 0, 0], 'fingers' => [0, 0, 2, 1, 0, 0], 'baseFret' => 1],
        'Em(maj9)'       => ['frets' => [0, 2, 1, 0, 0, 2], 'fingers' => [0, 2, 1, 0, 0, 3], 'baseFret' => 1],
        'Cm(maj7)'       => ['frets' => [-1, 3, 5, 4, 4, 3], 'fingers' => [0, 1, 4, 2, 3, 1], 'baseFret' => 3, 'barres' => [3]],
        'Dm(maj7)'       => ['frets' => [-1, -1, 0, 2, 2, 1], 'fingers' => [0, 0, 0, 2, 3, 1], 'baseFret' => 1],
        'Em(maj7)'       => ['frets' => [0, 2, 1, 0, 0, 0], 'fingers' => [0, 2, 1, 0, 0, 0], 'baseFret' => 1],
        'C7(#9b13)'      => ['frets' => [-1, 3, 2, 3, 4, 4], 'fingers' => [0, 2, 1, 3, 4, 4], 'baseFret' => 1],
        'E7(b9#11)'      => ['frets' => [0, 2, 0, 1, 3, 0], 'fingers' => [0, 2, 0, 1, 4, 0], 'baseFret' => 1],
        'A7(#9#11)'      => ['frets' => [-1, 0, 1, 0, 1, -1], 'fingers' => [0, 0, 1, 0, 2, 0], 'baseFret' => 1],
        'B7alt'          => ['frets' => [-1, 2, 1, 2, 3, -1], 'fingers' => [0, 2, 1, 3, 4, 0], 'baseFret' => 1],
        'F7(#11)'        => ['frets' => [1, 3, 1, 2, 0, -1], 'fingers' => [1, 3, 1, 2, 0, 0], 'baseFret' => 1],
        'Bb7(b9#9)'      => ['frets' => [-1, 1, 0, 1, 2, -1], 'fingers' => [0, 1, 0, 2, 3, 0], 'baseFret' => 1],
        'Eb7sus4(b9)'    => ['frets' => [-1, 6, 6, 6, 4, -1], 'fingers' => [0, 2, 3, 4, 1, 0], 'baseFret' => 4],
        'Cmaj7(#11)'     => ['frets' => [-1, 3, 4, 4, 0, 0], 'fingers' => [0, 1, 2, 3, 0, 0], 'baseFret' => 1],
        'Dmaj9(#11)'     => ['frets' => [-1, -1, 0, 2, 2, 4], 'fingers' => [0, 0, 0, 1, 1, 3], 'baseFret' => 1],
    ];

    public const UKULELE_CHORD_DB = [
        'C'    => [0, 0, 0, 3], 'Cm'   => [0, 3, 3, 3], 'C7'   => [0, 0, 0, 1], 'C7M'  => [0, 0, 0, 2],
        'C#'   => [1, 1, 1, 4], 'C#m'  => [6, 4, 4, 4], 'C#7'  => [1, 1, 1, 2], 'C#m7' => [1, 1, 0, 2], 'C#dim' => [0, 1, 0, 1],
        'D'    => [2, 2, 2, 0], 'Dm'   => [2, 2, 1, 0], 'D7'   => [2, 0, 2, 0], 'D7M'  => [2, 2, 2, 4], 'D#m'   => [3, 3, 2, 1],
        'Eb'   => [3, 3, 3, 1], 'Ebm'  => [3, 3, 2, 1], 'Eb7'  => [3, 1, 3, 1],
        'E'    => [4, 4, 4, 2], 'Em'   => [0, 4, 3, 2], 'E7'   => [1, 2, 0, 2], 'E7M'  => [1, 4, 0, 2],
        'F'    => [2, 0, 1, 0], 'Fm'   => [1, 0, 1, 3], 'F7'   => [2, 3, 1, 0], 'F7M'  => [2, 4, 1, 0],
        'F#'   => [3, 1, 2, 1], 'F#m'  => [2, 1, 2, 0], 'F#7'  => [3, 4, 2, 4], 'F#m7' => [2, 4, 2, 4],
        'G'    => [0, 2, 3, 2], 'Gm'   => [0, 2, 3, 1], 'G7'   => [0, 2, 1, 2], 'G7M'  => [0, 2, 2, 2],
        'G#'   => [5, 3, 4, 3], 'G#m'  => [1, 3, 4, 2], 'G#7'  => [1, 3, 2, 3],
        'A'    => [2, 1, 0, 0], 'Am'   => [2, 0, 0, 0], 'A7'   => [0, 1, 0, 0], 'A7M'  => [1, 1, 0, 0], 'A/C#' => [2, 1, 0, 4],
        'Bb'   => [3, 2, 1, 1], 'Bbm'  => [3, 1, 1, 1], 'Bb7'  => [1, 2, 1, 1],
        'B'    => [4, 3, 2, 2], 'Bm'   => [4, 2, 2, 2], 'B7'   => [2, 3, 2, 2], 'Bm7'  => [2, 2, 2, 2],
    ];

    /**
     * Analisa e resolve a estrutura harmônica de qualquer acorde
     */
    public static function parseChord(?string $str): array
    {
        if (empty($str) || $str === 'N.C.' || $str === 'nc') {
            return [
                'name'      => $str ?: 'C',
                'root'      => 'C',
                'rootPitch' => 0,
                'bassNote'  => 'C',
                'bassPitch' => 0,
                'pitches'   => [0, 4, 7],
                'notes'     => ['C', 'E', 'G'],
                'notesPt'   => ['Dó', 'Mi', 'Sol'],
            ];
        }

        $clean = trim($str);

        // Tratamento de Slash Chords / Inversão de baixo
        if (str_contains($clean, '/')) {
            $parts = explode('/', $clean, 2);
            if (preg_match('/^[A-G][#b]?/', $parts[1])) {
                $upper = self::parseSingleChord($parts[0]);
                $lowerPart = $parts[1];
                $isLowerChord = (bool)preg_match('/^[A-G][#b]?(m|maj|dim|aug|sus|7|9|11|13|°|\+)/i', $lowerPart);

                if ($isLowerChord) {
                    $lower = self::parseSingleChord($lowerPart);
                    $combinedPitches = array_values(array_unique(array_merge($lower['pitches'], $upper['pitches'])));
                    $combinedNotes = array_map(fn($p) => self::SEMITONES[$p], $combinedPitches);
                    $combinedNotesPt = array_map(fn($n) => self::NOTE_NAMES_PT[$n] ?? $n, $combinedNotes);

                    return [
                        'name'      => $clean,
                        'root'      => $lower['root'],
                        'rootPitch' => $lower['rootPitch'],
                        'bassNote'  => $lower['root'],
                        'bassPitch' => $lower['rootPitch'],
                        'pitches'   => $combinedPitches,
                        'notes'     => $combinedNotes,
                        'notesPt'   => $combinedNotesPt,
                    ];
                } else {
                    $bassNote = $lowerPart;
                    $normalizedBass = self::FLAT_MAP[$bassNote] ?? $bassNote;
                    $bassSemi = self::NOTE_TO_SEMI[$normalizedBass] ?? $upper['pitches'][0];
                    $combinedPitches = array_values(array_unique(array_merge([$bassSemi], $upper['pitches'])));
                    $combinedNotes = array_map(fn($p) => self::SEMITONES[$p], $combinedPitches);
                    $combinedNotesPt = array_map(fn($n) => self::NOTE_NAMES_PT[$n] ?? $n, $combinedNotes);

                    return [
                        'name'      => $clean,
                        'root'      => $upper['root'],
                        'rootPitch' => $upper['rootPitch'],
                        'bassNote'  => $bassNote,
                        'bassPitch' => $bassSemi,
                        'pitches'   => $combinedPitches,
                        'notes'     => $combinedNotes,
                        'notesPt'   => $combinedNotesPt,
                    ];
                }
            }
        }

        return self::parseSingleChord($clean);
    }

    private static function parseSingleChord(string $str): array
    {
        if (!preg_match('/^([A-G][#b]?)(.*)$/', $str, $matches)) {
            return [
                'name'      => $str,
                'root'      => 'C',
                'rootPitch' => 0,
                'bassNote'  => 'C',
                'bassPitch' => 0,
                'pitches'   => [0, 4, 7],
                'notes'     => ['C', 'E', 'G'],
                'notesPt'   => ['Dó', 'Mi', 'Sol'],
            ];
        }

        $rawRoot = $matches[1];
        $root = self::FLAT_MAP[$rawRoot] ?? $rawRoot;
        $rSemi = self::NOTE_TO_SEMI[$root] ?? 0;
        $desc = trim($matches[2] ?? '');

        $intervals = [0 => true]; // Tônica

        $hasSus4 = (bool)preg_match('/sus4|sus(?!2)/i', $desc);
        $hasSus2 = (bool)preg_match('/sus2/i', $desc);
        $hasDim = (bool)preg_match('/dim|°|o|º|ø|m7b5/i', $desc);
        $hasAug = (bool)preg_match('/aug|\+(?!\d|\()/i', $desc) || str_contains($desc, '#5') || str_contains($desc, '+5');
        $isMin = ((bool)preg_match('/m(?!aj)/', $desc) || str_contains($desc, '-')) && !$hasDim;
        $isAlt = (bool)preg_match('/alt/i', $desc);

        if ($hasSus4) {
            $intervals[5] = true;
            $intervals[7] = true;
        } elseif ($hasSus2) {
            $intervals[2] = true;
            $intervals[7] = true;
        } elseif ($hasDim) {
            $intervals[3] = true;
            $intervals[6] = true;
        } elseif ($hasAug) {
            $intervals[4] = true;
            $intervals[8] = true;
        } elseif ($isMin) {
            $intervals[3] = true;
            $intervals[7] = true;
        } else {
            $intervals[4] = true;
            $intervals[7] = true;
        }

        if ($isAlt) {
            $intervals[4] = true;
            $intervals[10] = true;
            $intervals[1] = true;
            $intervals[3] = true;
            $intervals[6] = true;
            $intervals[8] = true;
        }

        if (preg_match('~maj7|7M|7\+|Δ7|Δ|\(maj7\)|\/maj7~i', $desc)) {
            $intervals[11] = true;
        } elseif (preg_match('~°7|dim7|o7|º7~i', $desc)) {
            $intervals[9] = true;
        } elseif (preg_match('~(?<!maj|Δ|\+)7(?!\+|M|maj)~i', $desc)) {
            $intervals[10] = true;
        }

        if (preg_match('~maj9|\(maj9\)~i', $desc)) { $intervals[11] = true; $intervals[2] = true; }
        if (preg_match('~maj13~i', $desc)) { $intervals[11] = true; $intervals[2] = true; $intervals[9] = true; }
        if (preg_match('~6/9~i', $desc)) { $intervals[9] = true; $intervals[2] = true; }
        elseif (preg_match('~(?<![\d#b\+\-])6(?![/\d#b\+\-])~i', $desc) && !preg_match('~b6|#6~i', $desc)) { $intervals[9] = true; }
        if (preg_match('~(?<![\d#b\+\-])9(?![/\d#b\+\-])~i', $desc) && !preg_match('~b9|#9~i', $desc)) { $intervals[2] = true; }
        if (preg_match('~(?<![\d#b\+\-])11(?![/\d#b\+\-])~i', $desc) && !preg_match('~#11|b11~i', $desc)) { $intervals[5] = true; }
        if (preg_match('~(?<![\d#b\+\-])13(?![/\d#b\+\-])~i', $desc) && !preg_match('~b13|#13~i', $desc)) { $intervals[9] = true; }

        if (preg_match_all('~(add\s*[#b]?\d+|#\d+|b\d+|\+\d+|-\d+|maj\d+|alt)~i', $desc, $modMatches)) {
            foreach ($modMatches[0] as $rawTok) {
                $tok = strtolower(preg_replace('/\s+/', '', $rawTok));
                if (str_contains($tok, 'b9') || str_contains($tok, '-9')) $intervals[1] = true;
                elseif (str_contains($tok, '#9') || str_contains($tok, '+9')) $intervals[3] = true;
                elseif (str_contains($tok, 'add9') || $tok === '9') $intervals[2] = true;
                elseif (str_contains($tok, '#11') || str_contains($tok, '+11') || str_contains($tok, '#4')) $intervals[6] = true;
                elseif (str_contains($tok, 'b11')) $intervals[4] = true;
                elseif (str_contains($tok, 'add11') || $tok === '11') $intervals[5] = true;
                elseif (str_contains($tok, 'b13') || str_contains($tok, '-13') || str_contains($tok, 'b6')) $intervals[8] = true;
                elseif ($tok === '13' || str_contains($tok, 'add6') || $tok === '6') $intervals[9] = true;
                elseif ($tok === 'b5' || $tok === '-5') $intervals[6] = true;
                elseif ($tok === '#5' || $tok === '+5') $intervals[8] = true;
                elseif ($tok === 'maj7') $intervals[11] = true;
                elseif ($tok === 'maj9') { $intervals[11] = true; $intervals[2] = true; }
            }
        }

        if (str_contains($desc, '+') && !str_contains($desc, '7+') && !str_contains($desc, 'm7+')) {
            unset($intervals[7]);
            $intervals[8] = true;
        }

        $pitches = array_map(fn($i) => ($rSemi + $i) % 12, array_keys($intervals));
        $pitches = array_values(array_unique($pitches));
        $notes = array_map(fn($p) => self::SEMITONES[$p], $pitches);
        $notesPt = array_map(fn($n) => self::NOTE_NAMES_PT[$n] ?? $n, $notes);

        return [
            'name'      => $str,
            'root'      => $root,
            'rootPitch' => $rSemi,
            'bassNote'  => $root,
            'bassPitch' => $rSemi,
            'pitches'   => $pitches,
            'notes'     => $notes,
            'notesPt'   => $notesPt,
        ];
    }

    /**
     * Resolve o acorde para braço de Violão (6 cordas)
     */
    public static function resolveGuitarChord(string $chordName): array
    {
        if (empty($chordName)) {
            return ['frets' => [-1, 3, 2, 0, 1, 0], 'fingers' => [0, 3, 2, 0, 1, 0], 'baseFret' => 1];
        }

        // 1. Busca exata no dicionário estático
        if (isset(self::GUITAR_CHORD_DB[$chordName])) {
            return self::GUITAR_CHORD_DB[$chordName];
        }

        // 2. Busca nas formas especiais
        if (isset(self::SPECIAL_GUITAR_SHAPES[$chordName])) {
            return self::SPECIAL_GUITAR_SHAPES[$chordName];
        }

        $parsed = self::parseChord($chordName);

        // 3. Busca por chave normalizada (ex: Am, C#m7, D7M)
        $normalizedKey = $parsed['root'] . (str_contains($chordName, 'm') && !str_contains($chordName, 'maj') ? 'm' : '');
        if (isset(self::GUITAR_CHORD_DB[$normalizedKey]) && !str_contains($chordName, '(') && !str_contains($chordName, 'alt') && !str_contains($chordName, '/')) {
            return self::GUITAR_CHORD_DB[$normalizedKey];
        }

        // 4. Solver harmônico dinâmico com cobertura de notas
        return self::solveGuitarVoicing($parsed['pitches'], $parsed['bassPitch'], $parsed['rootPitch']);
    }

    /**
     * Solver dinâmico de digitações reais para Violão
     */
    public static function solveGuitarVoicing(array $pitches, int $bassSemi, int $rootSemi): array
    {
        if (empty($pitches)) {
            return ['frets' => [-1, 3, 2, 0, 1, 0], 'fingers' => [0, 3, 2, 0, 1, 0], 'baseFret' => 1];
        }

        $bestVoicing = null;
        $bestScore = -9999;

        for ($baseFret = 0; $baseFret <= 9; $baseFret++) {
            $minFret = $baseFret === 0 ? 0 : $baseFret;
            $maxFret = $baseFret === 0 ? 4 : $baseFret + 3;

            $frets = [-1, -1, -1, -1, -1, -1];
            $matchedPitches = [];
            $lowestString = -1;

            $bassFound = false;
            for ($s = 0; $s < 2; $s++) {
                for ($f = $minFret; $f <= $maxFret; $f++) {
                    $pitch = (self::STRINGS_MIDI[$s] + $f) % 12;
                    if ($pitch === $bassSemi) {
                        $frets[$s] = $f;
                        $matchedPitches[$pitch] = true;
                        $lowestString = $s;
                        $bassFound = true;
                        break;
                    }
                }
                if ($bassFound) break;
            }

            if (!$bassFound) continue;

            for ($s = $lowestString + 1; $s < 6; $s++) {
                $bestFretForString = -1;
                $bestPitchScore = -1;

                for ($f = $minFret; $f <= $maxFret; $f++) {
                    $pitch = (self::STRINGS_MIDI[$s] + $f) % 12;
                    if (in_array($pitch, $pitches)) {
                        $score = (!isset($matchedPitches[$pitch]) ? 10 : 2) - abs($f - ($baseFret ?: 2));
                        if ($score > $bestPitchScore) {
                            $bestPitchScore = $score;
                            $bestFretForString = $f;
                        }
                    }
                }
                if ($bestFretForString !== -1) {
                    $frets[$s] = $bestFretForString;
                    $matchedPitches[(self::STRINGS_MIDI[$s] + $bestFretForString) % 12] = true;
                }
            }

            $coverage = count($matchedPitches) / max(1, count($pitches));
            $playedCount = count(array_filter($frets, fn($f) => $f >= 0));
            if ($playedCount < 3) continue;

            $score = ($coverage * 100) + ($playedCount * 5) - ($baseFret * 2);
            if ($score > $bestScore) {
                $bestScore = $score;
                $nonZeroFrets = array_filter($frets, fn($f) => $f > 0);
                $calculatedBase = !empty($nonZeroFrets) ? min($nonZeroFrets) : 1;
                $fingers = array_map(function($f) use ($calculatedBase) {
                    if ($f <= 0) return 0;
                    $rel = $f - $calculatedBase;
                    return min(4, max(1, $rel + 1));
                }, $frets);

                $bestVoicing = [
                    'frets'    => $frets,
                    'baseFret' => $calculatedBase <= 3 ? 1 : $calculatedBase,
                    'fingers'  => $fingers,
                ];
            }
        }

        return $bestVoicing ?: ['frets' => [-1, 3, 2, 0, 1, 0], 'fingers' => [0, 3, 2, 0, 1, 0], 'baseFret' => 1];
    }

    /**
     * Resolve notas ativas para Teclado / Piano (pitch classes 0 a 11)
     */
    public static function resolvePianoChord(string $chordName): array
    {
        if (empty($chordName)) return [0, 4, 7];
        $parsed = self::parseChord($chordName);
        return $parsed['pitches'] ?: [0, 4, 7];
    }

    /**
     * Resolve trastes para Ukulele (4 cordas: G C E A)
     */
    public static function resolveUkuleleChord(string $chordName): array
    {
        if (empty($chordName)) return [0, 0, 0, 3];
        if (isset(self::UKULELE_CHORD_DB[$chordName])) {
            return self::UKULELE_CHORD_DB[$chordName];
        }

        $parsed = self::parseChord($chordName);
        $pitches = $parsed['pitches'];

        $bestFrets = [0, 0, 0, 3];
        $bestScore = -999;

        for ($f0 = 0; $f0 <= 5; $f0++) {
            $p0 = (self::UKE_STRINGS[0] + $f0) % 12;
            if (!in_array($p0, $pitches)) continue;
            for ($f1 = 0; $f1 <= 5; $f1++) {
                $p1 = (self::UKE_STRINGS[1] + $f1) % 12;
                if (!in_array($p1, $pitches)) continue;
                for ($f2 = 0; $f2 <= 5; $f2++) {
                    $p2 = (self::UKE_STRINGS[2] + $f2) % 12;
                    if (!in_array($p2, $pitches)) continue;
                    for ($f3 = 0; $f3 <= 5; $f3++) {
                        $p3 = (self::UKE_STRINGS[3] + $f3) % 12;
                        if (!in_array($p3, $pitches)) continue;

                        $matched = array_unique([$p0, $p1, $p2, $p3]);
                        $score = count($matched) * 10 - max($f0, $f1, $f2, $f3);
                        if ($score > $bestScore) {
                            $bestScore = $score;
                            $bestFrets = [$f0, $f1, $f2, $f3];
                        }
                    }
                }
            }
        }

        return $bestFrets;
    }

    /**
     * Gera o código SVG do braço de Violão (+10px: 86x106)
     */
    public static function renderGuitarSvg(string $chordName, ?array $chord = null): string
    {
        $chord = $chord ?: self::resolveGuitarChord($chordName);
        $width = 86;
        $height = 106;
        $numStrings = 6;
        $numFrets = 4;
        $marginX = 18;
        $marginTop = 20;
        $stringSpacing = ($width - 2 * $marginX) / ($numStrings - 1);
        $fretSpacing = ($height - $marginTop - 11) / $numFrets;
        $baseFret = $chord['baseFret'] ?? 1;

        $svg = "<svg width=\"{$width}\" height=\"{$height}\" viewBox=\"0 0 {$width} {$height}\" xmlns=\"http://www.w3.org/2000/svg\">";

        // Nut (Pestana zero) ou Traste inicial
        if ($baseFret === 1) {
            $svg .= "<rect x=\"{$marginX}\" y=\"{$marginTop}\" width=\"" . ($width - 2 * $marginX) . "\" height=\"3.5\" fill=\"#000000\" />";
        } else {
            $svg .= "<line x1=\"{$marginX}\" y1=\"{$marginTop}\" x2=\"" . ($width - $marginX) . "\" y2=\"{$marginTop}\" stroke=\"#000000\" stroke-width=\"1.5\" />";
            $labelY = $marginTop + $fretSpacing * 0.72;
            $svg .= "<text x=\"" . ($marginX - 3) . "\" y=\"{$labelY}\" text-anchor=\"end\" fill=\"#000000\" font-size=\"8\" font-weight=\"bold\" font-family=\"sans-serif\">{$baseFret}ª</text>";
        }

        // Trastes horizontais
        for ($f = 1; $f <= $numFrets; $f++) {
            $y = $marginTop + $f * $fretSpacing;
            $svg .= "<line x1=\"{$marginX}\" y1=\"{$y}\" x2=\"" . ($width - $marginX) . "\" y2=\"{$y}\" stroke=\"#000000\" stroke-width=\"1.1\" />";
        }

        // Cordas verticais (corda 0 é 6ª bordão mais grosso, corda 5 é 1ª mais fina)
        for ($s = 0; $s < $numStrings; $s++) {
            $x = $marginX + $s * $stringSpacing;
            $sw = 1.7 - ($s * 0.16);
            $svg .= "<line x1=\"{$x}\" y1=\"{$marginTop}\" x2=\"{$x}\" y2=\"" . ($marginTop + $numFrets * $fretSpacing) . "\" stroke=\"#000000\" stroke-width=\"{$sw}\" />";
        }

        $frets = $chord['frets'] ?? [];
        $fingers = $chord['fingers'] ?? [];

        // Detectar se há pestana (barre)
        $barreFret = null;
        $barreStrings = [];
        if (!empty($chord['barres'])) {
            $barreFret = $chord['barres'][0];
        } else {
            // Se o dedo 1 estiver em múltiplas cordas no mesmo traste
            $fret1Counts = [];
            foreach ($frets as $sIdx => $f) {
                if ($f > 0 && ($fingers[$sIdx] ?? 0) === 1) {
                    $fret1Counts[$f][] = $sIdx;
                }
            }
            foreach ($fret1Counts as $f => $sIndices) {
                if (count($sIndices) >= 2) {
                    $barreFret = $f;
                    $barreStrings = $sIndices;
                    break;
                }
            }
        }

        if ($barreFret !== null && empty($barreStrings)) {
            foreach ($frets as $sIdx => $f) {
                if ($f >= $barreFret && ($fingers[$sIdx] ?? 0) <= 1) {
                    $barreStrings[] = $sIdx;
                }
            }
        }

        $renderedBarre = false;
        if ($barreFret !== null && count($barreStrings) >= 2) {
            $relBarreFret = $barreFret - ($baseFret - 1);
            if ($relBarreFret >= 1 && $relBarreFret <= $numFrets) {
                $minS = min($barreStrings);
                $maxS = max($barreStrings);
                $bx1 = $marginX + $minS * $stringSpacing;
                $bx2 = $marginX + $maxS * $stringSpacing;
                $by = $marginTop + ($relBarreFret - 0.5) * $fretSpacing;
                $bw = ($bx2 - $bx1) + 9;
                $svg .= "<rect x=\"" . ($bx1 - 4.5) . "\" y=\"" . ($by - 4.5) . "\" width=\"{$bw}\" height=\"9\" rx=\"4.5\" fill=\"#000000\" />";
                $svg .= "<text x=\"" . ($bx1) . "\" y=\"" . ($by + 2.8) . "\" text-anchor=\"middle\" fill=\"#ffffff\" font-size=\"7\" font-weight=\"bold\" font-family=\"sans-serif\">1</text>";
                $renderedBarre = true;
            }
        }

        // Indicadores e bolinhas
        foreach ($frets as $sIdx => $fret) {
            $x = $marginX + $sIdx * $stringSpacing;
            if ($fret === -1) {
                $svg .= "<text x=\"{$x}\" y=\"" . ($marginTop - 4) . "\" text-anchor=\"middle\" fill=\"#000000\" font-size=\"9\" font-weight=\"bold\" font-family=\"DejaVu Sans, Arial, sans-serif\">×</text>";
            } elseif ($fret === 0) {
                $svg .= "<circle cx=\"{$x}\" cy=\"" . ($marginTop - 6) . "\" r=\"2.8\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.1\" />";
            } else {
                $relFret = $fret - ($baseFret - 1);
                if ($relFret >= 1 && $relFret <= $numFrets) {
                    $y = $marginTop + ($relFret - 0.5) * $fretSpacing;
                    $finger = $fingers[$sIdx] ?? 0;
                    // Se não for coberto pela barra desenhada
                    if (!$renderedBarre || $fret !== $barreFret || $finger > 1) {
                        $svg .= "<circle cx=\"{$x}\" cy=\"{$y}\" r=\"4.5\" fill=\"#000000\" stroke=\"#000000\" stroke-width=\"0.5\" />";
                        if ($finger > 0) {
                            $svg .= "<text x=\"{$x}\" y=\"" . ($y + 2.8) . "\" text-anchor=\"middle\" fill=\"#ffffff\" font-size=\"7\" font-weight=\"bold\" font-family=\"sans-serif\">{$finger}</text>";
                        }
                    }
                }
            }
        }

        $svg .= "</svg>";
        return $svg;
    }

    /**
     * Gera o código SVG do Teclado / Piano (2 oitavas) em estilo Preto e Branco (+10px: 145x57)
     */
    public static function renderPianoSvg(string $chordName, ?array $activePitches = null): string
    {
        $activePitches = $activePitches ?: self::resolvePianoChord($chordName);
        $whiteKeys = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23];
        $blackKeys = [
            ['pitch' => 1, 'pos' => 0], ['pitch' => 3, 'pos' => 1], ['pitch' => 6, 'pos' => 3],
            ['pitch' => 8, 'pos' => 4], ['pitch' => 10, 'pos' => 5], ['pitch' => 13, 'pos' => 7],
            ['pitch' => 15, 'pos' => 8], ['pitch' => 18, 'pos' => 10], ['pitch' => 20, 'pos' => 11], ['pitch' => 22, 'pos' => 12]
        ];

        $kw = 10.2;
        $kh = 54;
        $bkw = 6.2;
        $bkh = 32;
        $svgW = count($whiteKeys) * $kw + 2;
        $svgH = $kh + 3;

        $svg = "<svg width=\"{$svgW}\" height=\"{$svgH}\" viewBox=\"0 0 {$svgW} {$svgH}\" xmlns=\"http://www.w3.org/2000/svg\">";
        foreach ($whiteKeys as $idx => $p) {
            $pitchClass = $p % 12;
            $isActive = in_array($pitchClass, $activePitches);
            $x = $idx * $kw + 1;
            $svg .= "<rect x=\"{$x}\" y=\"1\" width=\"" . ($kw - 1) . "\" height=\"{$kh}\" rx=\"1.2\" fill=\"#ffffff\" stroke=\"#000000\" stroke-width=\"0.8\" />";
            if ($isActive) {
                $dotX = $x + ($kw - 1) / 2;
                $dotY = $kh - 8;
                $svg .= "<circle cx=\"{$dotX}\" cy=\"{$dotY}\" r=\"3.2\" fill=\"#000000\" />";
            }
        }
        foreach ($blackKeys as $bk) {
            $pitchClass = $bk['pitch'] % 12;
            $isActive = in_array($pitchClass, $activePitches);
            $x = ($bk['pos'] + 1) * $kw - ($bkw / 2) + 0.5;
            $svg .= "<rect x=\"{$x}\" y=\"1\" width=\"{$bkw}\" height=\"{$bkh}\" rx=\"1\" fill=\"#000000\" stroke=\"#000000\" stroke-width=\"0.6\" />";
            if ($isActive) {
                $dotX = $x + $bkw / 2;
                $dotY = $bkh - 6.5;
                $svg .= "<circle cx=\"{$dotX}\" cy=\"{$dotY}\" r=\"2.5\" fill=\"#ffffff\" />";
            }
        }
        $svg .= "</svg>";

        return $svg;
    }

    /**
     * Gera o código SVG do braço de Ukulele (4 cordas) em estilo Preto e Branco (+10px: 82x106)
     */
    public static function renderUkuleleSvg(string $chordName, ?array $frets = null): string
    {
        $frets = $frets ?: self::resolveUkuleleChord($chordName);
        $width = 82;
        $height = 106;
        $numStrings = 4;
        $numFrets = 4;
        $marginX = 18;
        $marginTop = 20;
        $stringSpacing = ($width - 2 * $marginX) / ($numStrings - 1);
        $fretSpacing = ($height - $marginTop - 11) / $numFrets;

        $svg = "<svg width=\"{$width}\" height=\"{$height}\" viewBox=\"0 0 {$width} {$height}\" xmlns=\"http://www.w3.org/2000/svg\">";
        $svg .= "<rect x=\"{$marginX}\" y=\"{$marginTop}\" width=\"" . ($width - 2 * $marginX) . "\" height=\"3.5\" fill=\"#000000\" />";

        for ($f = 1; $f <= $numFrets; $f++) {
            $y = $marginTop + $f * $fretSpacing;
            $svg .= "<line x1=\"{$marginX}\" y1=\"{$y}\" x2=\"" . ($width - $marginX) . "\" y2=\"{$y}\" stroke=\"#000000\" stroke-width=\"1.1\" />";
        }

        for ($s = 0; $s < $numStrings; $s++) {
            $x = $marginX + $s * $stringSpacing;
            $svg .= "<line x1=\"{$x}\" y1=\"{$marginTop}\" x2=\"{$x}\" y2=\"" . ($marginTop + $numFrets * $fretSpacing) . "\" stroke=\"#000000\" stroke-width=\"1.3\" />";
        }

        foreach ($frets as $sIdx => $fret) {
            $x = $marginX + $sIdx * $stringSpacing;
            if ($fret === -1) {
                $svg .= "<text x=\"{$x}\" y=\"" . ($marginTop - 4) . "\" text-anchor=\"middle\" fill=\"#000000\" font-size=\"9\" font-weight=\"bold\" font-family=\"DejaVu Sans, Arial, sans-serif\">×</text>";
            } elseif ($fret === 0) {
                $svg .= "<circle cx=\"{$x}\" cy=\"" . ($marginTop - 6) . "\" r=\"2.8\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.1\" />";
            } else {
                $y = $marginTop + ($fret - 0.5) * $fretSpacing;
                $svg .= "<circle cx=\"{$x}\" cy=\"{$y}\" r=\"4.5\" fill=\"#000000\" stroke=\"#000000\" stroke-width=\"0.5\" />";
            }
        }

        $svg .= "</svg>";
        return $svg;
    }

    /**
     * Renderiza o Card HTML de um único acorde
     */
    public static function renderChordCardHtml(string $chordName, string $instrument = 'violao'): string
    {
        $cleanChordName = htmlspecialchars($chordName);
        $instSlug = self::normalizeInstrumentSlug($instrument);

        if ($instSlug === 'teclado') {
            $svg = self::renderPianoSvg($chordName);
        } elseif ($instSlug === 'ukulele') {
            $svg = self::renderUkuleleSvg($chordName);
        } else {
            $svg = self::renderGuitarSvg($chordName);
        }

        return "<div style=\"text-align: center; font-family: 'inter', sans-serif; page-break-inside: avoid; padding: 2px 0;\">
            <div style=\"font-size: 8.5pt; font-weight: bold; color: #000000; margin-bottom: 2px; text-align: center;\">{$cleanChordName}</div>
            <div style=\"text-align: center;\">{$svg}</div>
        </div>";
    }

    /**
     * Normaliza a chave do instrumento para 'violao', 'teclado' ou 'ukulele'
     */
    public static function normalizeInstrumentSlug(?string $instrument): string
    {
        $lower = strtolower(trim((string)$instrument));
        return match ($lower) {
            'teclado', 'piano'          => 'teclado',
            'ukulele', 'uke'            => 'ukulele',
            'guitarra', 'violao', 'violão' => 'violao',
            default                     => 'violao',
        };
    }

    /**
     * Retorna o nome amigável em maiúsculas do instrumento
     */
    public static function getInstrumentLabel(?string $instrument): string
    {
        $slug = self::normalizeInstrumentSlug($instrument);
        return match ($slug) {
            'teclado' => 'Teclado / Piano',
            'ukulele' => 'Ukulele',
            default   => 'Violão',
        };
    }

    /**
     * Renderiza o bloco completo da seção de acordes no final do PDF
     */
    public static function renderChordsSectionHtml(array $chords, string $instrument = 'violao'): string
    {
        $instSlug = self::normalizeInstrumentSlug($instrument);

        // Deduplica os acordes mantendo a ordem de primeira aparição
        $cleanChords = [];
        $seen = [];
        foreach ($chords as $ch) {
            $cStr = trim((string)$ch);
            if ($cStr === '' || strtoupper($cStr) === 'N.C.' || strtoupper($cStr) === 'NC') continue;
            if (!isset($seen[$cStr])) {
                $seen[$cStr] = true;
                $cleanChords[] = $cStr;
            }
        }

        if (empty($cleanChords)) {
            return '';
        }

        $iconPath = public_path("images/cifras/icon-{$instSlug}.svg");
        $iconHtml = '';
        if (file_exists($iconPath)) {
            $iconHtml = '<img src="' . $iconPath . '" style="width: 22px; height: 22px; vertical-align: middle;" />';
        }

        $colsPerRow = $instSlug === 'teclado' ? 4 : 9;
        $colWidthPercent = round(100 / $colsPerRow, 2);

        $html = '<div style="margin-top: 14px; page-break-inside: avoid;">';
        $html .= '<table width="100%" cellpadding="0" cellspacing="0" style="width: 100%; margin-bottom: 8px; border-collapse: collapse; border: none;">
            <tr>
                <td style="width: 13%; vertical-align: middle; padding-right: 8px; white-space: nowrap;">
                    ' . $iconHtml . '
                    <span style="font-family: \'inter\', sans-serif; font-size: 11pt; font-weight: bold; color: #854d0e; vertical-align: middle; margin-left: 6px;">ACORDES</span>
                </td>
                <td style="width: 87%; vertical-align: middle; padding: 0;">
                    <svg width="100%" height="4" viewBox="0 0 600 4" preserveAspectRatio="none"><line x1="0" y1="2" x2="600" y2="2" stroke="#cab3b3" stroke-width="1.5" /></svg>
                </td>
            </tr>
        </table>';

        $html .= '<table cellpadding="1" cellspacing="0" style="width: 100%; border-collapse: collapse;">';

        $chunks = array_chunk($cleanChords, $colsPerRow);
        foreach ($chunks as $rowChords) {
            $html .= '<tr style="page-break-inside: avoid;">';
            foreach ($rowChords as $ch) {
                $cardHtml = self::renderChordCardHtml($ch, $instSlug);
                $html .= '<td style="width: ' . $colWidthPercent . '%; vertical-align: top; text-align: center; padding: 1px;">' . $cardHtml . '</td>';
            }
            // Completa colunas vazias para manter larguras consistentes em todas as linhas
            $emptyCols = $colsPerRow - count($rowChords);
            for ($i = 0; $i < $emptyCols; $i++) {
                $html .= '<td style="width: ' . $colWidthPercent . '%;"></td>';
            }
            $html .= '</tr>';
        }

        $html .= '</table>';
        $html .= '</div>';

        return $html;
    }

    /**
     * Gera uma imagem PNG composta (Base64 Data URI) com os avatares circulares dos compositores
     * empilhados horizontalmente (primeiro sobre o segundo, segundo sobre o terceiro, etc.).
     * Cada avatar tem tamanho $avatarSize x $avatarSize (padrão 60px x 60px) com borda branca anti-aliasing via supersampling.
     */
    public static function generateCompositeAvatarsPng(array $composers, int $avatarSize = 60, float $overlapRatio = 0.5): string
    {
        if (empty($composers)) {
            return '';
        }

        $count = count($composers);
        $scale = 2; // Supersampling 2x para bordas e curvas perfeitamente nítidas e anti-aliasing suave
        $avatars = [];

        foreach ($composers as $comp) {
            $photoPath = null;
            $rawPhoto = $comp['photo'] ?? null;

            if ($rawPhoto) {
                if (str_starts_with($rawPhoto, 'data:image/')) {
                    $photoPath = $rawPhoto;
                } else {
                    $cleanPhoto = ltrim(str_replace('storage/', '', $rawPhoto), '/');
                    $possiblePaths = [
                        public_path('storage/' . $cleanPhoto),
                        storage_path('app/public/' . $cleanPhoto),
                        storage_path('app/' . $cleanPhoto),
                        public_path($cleanPhoto),
                    ];
                    foreach ($possiblePaths as $p) {
                        if (file_exists($p) && is_file($p)) {
                            $photoPath = $p;
                            break;
                        }
                    }
                }
            }

            $name = $comp['name'] ?? 'Compositor';
            $initial = mb_strtoupper(mb_substr($name, 0, 1));
            $avatars[] = self::createCircularAvatarResource($photoPath, $initial, $avatarSize, $scale);
        }

        $step = (int)round($avatarSize * $overlapRatio);
        $totalWidth = $avatarSize + ($count - 1) * $step;

        $composite = imagecreatetruecolor($totalWidth, $avatarSize);
        imagealphablending($composite, false);
        imagesavealpha($composite, true);
        $transparent = imagecolorallocatealpha($composite, 0, 0, 0, 127);
        imagefilledrectangle($composite, 0, 0, $totalWidth, $avatarSize, $transparent);

        imagealphablending($composite, true);

        // Ordem de camadas: o primeiro sobre o segundo, o segundo sobre o terceiro...
        // Logo, desenhamos da direita para a esquerda (do último para o primeiro),
        // para que cada anterior sobreponha o posterior!
        for ($i = $count - 1; $i >= 0; $i--) {
            $posX = $i * $step;
            imagecopy($composite, $avatars[$i], $posX, 0, 0, 0, $avatarSize, $avatarSize);
            imagedestroy($avatars[$i]);
        }

        ob_start();
        imagepng($composite);
        $pngData = ob_get_clean();
        imagedestroy($composite);

        return 'data:image/png;base64,' . base64_encode($pngData);
    }

    /**
     * Cria um resource GD de avatar circular de $size x $size com borda branca e anti-aliasing via supersampling
     */
    private static function createCircularAvatarResource(?string $photoPath, string $initial, int $finalSize = 70, int $scale = 2)
    {
        $size = $finalSize * $scale;
        $target = imagecreatetruecolor($size, $size);
        imagealphablending($target, false);
        imagesavealpha($target, true);
        $trans = imagecolorallocatealpha($target, 0, 0, 0, 127);
        imagefilledrectangle($target, 0, 0, $size, $size, $trans);

        $src = null;
        if (!empty($photoPath)) {
            if (str_starts_with($photoPath, 'data:image/')) {
                $parts = explode(',', $photoPath, 2);
                if (isset($parts[1])) {
                    $data = base64_decode($parts[1]);
                    $src = @imagecreatefromstring($data);
                }
            } elseif (file_exists($photoPath) && is_file($photoPath)) {
                $data = @file_get_contents($photoPath);
                if ($data) {
                    $src = @imagecreatefromstring($data);
                }
            }
        }

        $radius = $size / 2.0;
        $cx = $radius;
        $cy = $radius;
        $borderW = 2.5 * $scale; // 5px no supersampling 2x = 2.5px no final
        $rInner = $radius - $borderW;

        if ($src) {
            $sw = imagesx($src);
            $sh = imagesy($src);
            $minDim = min($sw, $sh);
            $srcX = ($sw - $minDim) / 2.0;
            $srcY = ($sh - $minDim) / 2.0;

            for ($x = 0; $x < $size; $x++) {
                for ($y = 0; $y < $size; $y++) {
                    $dx = ($x + 0.5) - $cx;
                    $dy = ($y + 0.5) - $cy;
                    $dist = sqrt($dx * $dx + $dy * $dy);
                    if ($dist <= $rInner) {
                        $sx = (int)($srcX + ($x / $size) * $minDim);
                        $sy = (int)($srcY + ($y / $size) * $minDim);
                        $color = imagecolorat($src, $sx, $sy);
                        imagesetpixel($target, $x, $y, $color);
                    } elseif ($dist <= $radius) {
                        $white = imagecolorallocate($target, 255, 255, 255);
                        imagesetpixel($target, $x, $y, $white);
                    }
                }
            }
            imagedestroy($src);
        } else {
            $bg = imagecolorallocate($target, 30, 41, 59); // slate-800 #1e293b
            $white = imagecolorallocate($target, 255, 255, 255);
            for ($x = 0; $x < $size; $x++) {
                for ($y = 0; $y < $size; $y++) {
                    $dx = ($x + 0.5) - $cx;
                    $dy = ($y + 0.5) - $cy;
                    $dist = sqrt($dx * $dx + $dy * $dy);
                    if ($dist <= $rInner) {
                        imagesetpixel($target, $x, $y, $bg);
                    } elseif ($dist <= $radius) {
                        imagesetpixel($target, $x, $y, $white);
                    }
                }
            }

            $fontFile = public_path('fonts/Inter-Bold.ttf');
            $char = strtoupper(substr($initial, 0, 1) ?: 'C');
            if (file_exists($fontFile)) {
                $fontSize = (int)($size * 0.35);
                $bbox = imagettfbbox($fontSize, 0, $fontFile, $char);
                $tw = abs($bbox[4] - $bbox[0]);
                $th = abs($bbox[5] - $bbox[1]);
                $tx = (int)(($size - $tw) / 2);
                $ty = (int)(($size + $th) / 2);
                imagettftext($target, $fontSize, 0, $tx, $ty, $white, $fontFile, $char);
            }
        }

        $downsampled = imagecreatetruecolor($finalSize, $finalSize);
        imagealphablending($downsampled, false);
        imagesavealpha($downsampled, true);
        imagefilledrectangle($downsampled, 0, 0, $finalSize, $finalSize, $trans);
        imagecopyresampled($downsampled, $target, 0, 0, 0, 0, $finalSize, $finalSize, $size, $size);
        imagedestroy($target);

        return $downsampled;
    }

    /**
     * Extrai acordes de uma estrutura de seções
     */
    public static function extractChordsFromSections(array $sections): array
    {
        $chords = [];
        foreach ($sections as $sec) {
            foreach ($sec['chords_only'] ?? [] as $co) {
                $cStr = trim((string)$co);
                if ($cStr !== '') $chords[] = $cStr;
            }
            foreach ($sec['lines'] ?? [] as $line) {
                $lineChords = !empty($line['chords']) ? $line['chords'] : ($line['chords_positioned'] ?? []);
                usort($lineChords, fn($a, $b) => ($a['char_index'] ?? $a['index'] ?? 0) <=> ($b['char_index'] ?? $b['index'] ?? 0));
                foreach ($lineChords as $c) {
                    $cStr = trim((string)($c['chord'] ?? $c['name'] ?? ''));
                    if ($cStr !== '') $chords[] = $cStr;
                }
            }
        }
        return $chords;
    }

    /**
     * Extrai acordes de texto puro via Regex
     */
    public static function extractChordsFromText(string $text): array
    {
        $chords = [];
        $pattern = '/(?:^|(?<=\s))([A-G][#b]?(?:[a-zA-Z0-9#b\+\-°ºoøΔ\/]|\([^\)]+\))+)(?=\s|$)/';
        if (preg_match_all($pattern, $text, $matches)) {
            foreach ($matches[1] as $c) {
                $cStr = trim($c);
                if ($cStr !== '') $chords[] = $cStr;
            }
        }
        return $chords;
    }
}
