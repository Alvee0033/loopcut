#!/usr/bin/env python3
import os, sys
sys.path.insert(0, "/home/alvee/Desktop/video_studio/3d_explainers/shared")
import render_template

PROJECT_DIR = os.path.dirname(os.path.abspath(__file__))
render_template.render(
    project_dir=PROJECT_DIR,
    html_file="preview_helicopter_works.html",
    audio_file="helicopter_works_full_audio.m4a",
    output_mp4="/home/alvee/Desktop/video_studio/Rendered_Videos/helicopter_works_1080x1920.mp4",
    duration=60.0,
    fps=30,
)
