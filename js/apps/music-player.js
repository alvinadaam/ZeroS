// Music Player Application - v1.1.0 with Real Audio
class MusicPlayerApp {
    constructor(windowId, args = {}) {
        this.windowId = windowId;
        this.window = window.windowManager.getWindow(windowId);
        this.currentTrack = null;
        this.isPlaying = false;
        this.volume = 0.7;
        this.currentTime = 0;
        this.duration = 0;
        this.playlist = [];
        this.currentTrackIndex = 0;
        this.audio = new Audio();
        this.audioReady = false;
        
        this.initializeAudio();
        this.initializeElements();
        this.setupEventListeners();
        this.setupDragAndDrop();
        this.loadPlaylist();
        this.updateDisplay();
    }

    initializeAudio() {
        // Configure HTML5 audio element
        this.audio.volume = this.volume;
        this.audio.preload = 'metadata';
        
        // Audio event listeners
        this.audio.addEventListener('loadedmetadata', () => {
            this.duration = this.audio.duration;
            this.audioReady = true;
            this.updateDisplay();
        });
        
        this.audio.addEventListener('timeupdate', () => {
            this.currentTime = this.audio.currentTime;
            this.updateDisplay();
        });
        
        this.audio.addEventListener('ended', () => {
            this.nextTrack();
        });
        
        this.audio.addEventListener('error', (e) => {
            console.error('Audio error:', e);
            window.desktop.showNotification('Audio playback error', 'error');
            this.pause();
        });
        
        this.audio.addEventListener('canplay', () => {
            this.audioReady = true;
        });
    }

    initializeElements() {
        const content = this.window.element.querySelector('.window-content');
        this.trackTitle = content.querySelector('#mp-track-title');
        this.trackArtist = content.querySelector('#mp-track-artist');
        this.progressContainer = content.querySelector('#mp-progress-container');
        this.progressFill = content.querySelector('#mp-progress-fill');
        this.currentTimeDisplay = content.querySelector('#mp-current-time');
        this.totalTimeDisplay = content.querySelector('#mp-total-time');
        this.playPauseBtn = content.querySelector('#mp-play-pause');
        this.previousBtn = content.querySelector('#mp-previous');
        this.nextBtn = content.querySelector('#mp-next');
        this.volumeSlider = content.querySelector('#mp-volume-slider');
        this.volumeFill = content.querySelector('#mp-volume-fill');
        this.playlistContainer = content.querySelector('.playlist');
        this.importBtn = content.querySelector('#mp-import');
    }

    setupEventListeners() {
        // Control buttons
        this.playPauseBtn.addEventListener('click', () => this.togglePlayPause());
        this.previousBtn.addEventListener('click', () => this.previousTrack());
        this.nextBtn.addEventListener('click', () => this.nextTrack());
        this.importBtn.addEventListener('click', () => this.importMusicFiles());

        // Progress bar
        this.progressContainer.addEventListener('click', (e) => {
            const rect = this.progressContainer.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const percentage = clickX / rect.width;
            this.seekTo(percentage);
        });

        // Volume control
        this.volumeSlider.addEventListener('click', (e) => {
            const rect = this.volumeSlider.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const percentage = clickX / rect.width;
            this.setVolume(percentage);
        });

        // Keyboard shortcuts
        this.window.element.addEventListener('keydown', (e) => {
            switch (e.key) {
                case ' ':
                    e.preventDefault();
                    this.togglePlayPause();
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    this.seekRelative(-10);
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.seekRelative(10);
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this.adjustVolume(0.1);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.adjustVolume(-0.1);
                    break;
                case 'n':
                    if (e.ctrlKey) {
                        e.preventDefault();
                        this.nextTrack();
                    }
                    break;
                case 'p':
                    if (e.ctrlKey) {
                        e.preventDefault();
                        this.previousTrack();
                    }
                    break;
            }
        });

        // Focus window to receive keyboard events
        this.window.element.setAttribute('tabindex', '0');
        this.window.element.focus();
    }

    async loadPlaylist() {
        try {
            // First, create sample tracks if they don't exist
            await this.createSampleTracks();
            
            // Load music files from the Music directory
            await window.fileSystem.initPromise; // Ensure file system is ready
            const musicFiles = await window.fileSystem.listDirectory('/home/user/Music');
            
            this.playlist = [];
            
            // Add sample tracks first
            const sampleTracks = this.getSampleTracks();
            this.playlist.push(...sampleTracks);
            
            // Add user uploaded files
            for (const file of musicFiles) {
                if (file.type === 'file' && this.isAudioFile(file.name)) {
                    const track = await this.createTrackFromFile(file);
                    this.playlist.push(track);
                }
            }
            
            // Load current track if playlist exists
            if (this.playlist.length > 0) {
                this.currentTrackIndex = 0;
                this.loadCurrentTrack();
            }
            
        } catch (error) {
            console.error('Failed to load playlist:', error);
            // Fallback to sample tracks only
            this.playlist = this.getSampleTracks();
            this.currentTrackIndex = 0;
            this.loadCurrentTrack();
        }
    }

    getSampleTracks() {
        // Sample tracks with base64 encoded short audio clips or URLs
        return [
            {
                id: 'sample_1',
                title: 'Digital Dreams',
                artist: 'Synthwave Artist',
                duration: 30, // 30 second sample
                url: this.createSampleAudioURL('digital_dreams'),
                type: 'sample',
                albumArt: null
            },
            {
                id: 'sample_2',
                title: 'Neon Nights',
                artist: 'Retro Futurist',
                duration: 30,
                url: this.createSampleAudioURL('neon_nights'),
                type: 'sample',
                albumArt: null
            },
            {
                id: 'sample_3',
                title: 'Cyber City',
                artist: 'Electronic Ensemble',
                duration: 30,
                url: this.createSampleAudioURL('cyber_city'),
                type: 'sample',
                albumArt: null
            }
        ];
    }

    createSampleAudioURL(trackName) {
        // Create a simple tone generator for demo purposes
        // In a real implementation, you'd have actual sample audio files
        return this.generateToneURL(trackName);
    }

    generateToneURL(trackName) {
        // Generate a simple audio tone for demonstration
        // This creates a short audio clip programmatically
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const duration = 30; // 30 seconds
        const sampleRate = audioContext.sampleRate;
        const buffer = audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        const data = buffer.getChannelData(0);
        
        // Generate different tones for different tracks
        const frequencies = {
            'digital_dreams': [440, 554.37, 659.25], // A, C#, E
            'neon_nights': [523.25, 659.25, 783.99], // C, E, G
            'cyber_city': [349.23, 440, 523.25] // F, A, C
        };
        
        const freqs = frequencies[trackName] || [440];
        
        for (let i = 0; i < data.length; i++) {
            let sample = 0;
            const time = i / sampleRate;
            
            // Create a simple melody with multiple frequencies
            freqs.forEach((freq, index) => {
                const phase = (time * freq * 2 * Math.PI) + (index * Math.PI / 3);
                sample += Math.sin(phase) * 0.1 * Math.exp(-time * 0.1); // Fade out
            });
            
            data[i] = sample / freqs.length;
        }
        
        // Convert buffer to blob URL
        const wav = this.audioBufferToWav(buffer);
        return URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
    }

    audioBufferToWav(buffer) {
        // Simple WAV file creation (simplified version)
        const length = buffer.length;
        const arrayBuffer = new ArrayBuffer(44 + length * 2);
        const view = new DataView(arrayBuffer);
        
        // WAV header
        const writeString = (offset, string) => {
            for (let i = 0; i < string.length; i++) {
                view.setUint8(offset + i, string.charCodeAt(i));
            }
        };
        
        writeString(0, 'RIFF');
        view.setUint32(4, 36 + length * 2, true);
        writeString(8, 'WAVE');
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, buffer.sampleRate, true);
        view.setUint32(28, buffer.sampleRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        writeString(36, 'data');
        view.setUint32(40, length * 2, true);
        
        // Convert float samples to 16-bit PCM
        const data = buffer.getChannelData(0);
        let offset = 44;
        for (let i = 0; i < length; i++) {
            const sample = Math.max(-1, Math.min(1, data[i]));
            view.setInt16(offset, sample * 0x7FFF, true);
            offset += 2;
        }
        
        return arrayBuffer;
    }

    async createSampleTracks() {
        // This method would create sample audio files in the Music directory
        // For now, we'll just ensure the Music directory exists
        try {
            const musicExists = await window.fileSystem.exists('/home/user/Music');
            if (!musicExists) {
                await window.fileSystem.createDirectory('/home/user', 'Music');
            }
        } catch (error) {
            console.error('Failed to create Music directory:', error);
        }
    }

    async createTrackFromFile(file) {
        try {
            const audioBlob = await window.fileSystem.readFile(file.path);
            const url = URL.createObjectURL(audioBlob);
            
            return {
                id: file.path,
                title: this.extractTitle(file.name),
                artist: 'Unknown Artist',
                duration: 0, // Will be set when audio loads
                url: url,
                type: 'user',
                filePath: file.path,
                albumArt: null
            };
        } catch (error) {
            console.error('Failed to create track from file:', error);
            return null;
        }
    }

    extractTitle(filename) {
        // Remove extension and clean up filename for display
        return filename.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
    }

    isAudioFile(filename) {
        const audioExtensions = ['.mp3', '.wav', '.ogg', '.m4a'];
        const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
        return audioExtensions.includes(ext);
    }

    savePlaylist() {
        localStorage.setItem('miniOS_music_playlist', JSON.stringify(this.playlist));
    }

    loadCurrentTrack() {
        if (this.playlist.length > 0) {
            this.currentTrack = this.playlist[this.currentTrackIndex];
            
            // Load audio source
            if (this.currentTrack.url) {
                this.audio.src = this.currentTrack.url;
                this.audioReady = false;
                
                // Duration will be set in loadedmetadata event
                this.duration = this.currentTrack.duration || 0;
            }
        }
    }

    updateDisplay() {
        if (this.currentTrack) {
            this.trackTitle.textContent = this.currentTrack.title;
            this.trackArtist.textContent = this.currentTrack.artist;
            this.totalTimeDisplay.textContent = this.formatTime(this.duration);
        } else {
            this.trackTitle.textContent = 'No track selected';
            this.trackArtist.textContent = 'Unknown Artist';
            this.totalTimeDisplay.textContent = '0:00';
        }

        this.currentTimeDisplay.textContent = this.formatTime(this.currentTime);
        this.updateProgressBar();
        this.updateVolumeBar();
        this.updatePlayButton();
        this.renderPlaylist();
    }

    updateProgressBar() {
        const percentage = this.duration > 0 ? (this.currentTime / this.duration) * 100 : 0;
        this.progressFill.style.width = percentage + '%';
    }

    updateVolumeBar() {
        this.volumeFill.style.width = (this.volume * 100) + '%';
    }

    updatePlayButton() {
        const icon = this.playPauseBtn.querySelector('i');
        icon.className = this.isPlaying ? 'fas fa-pause' : 'fas fa-play';
        this.playPauseBtn.title = this.isPlaying ? 'Pause' : 'Play';
    }

    renderPlaylist() {
        const playlistItems = this.playlistContainer.querySelectorAll('.playlist-item');
        
        // Remove existing items except the title
        playlistItems.forEach(item => {
            if (!item.classList.contains('playlist-title')) {
                item.remove();
            }
        });

        // Add playlist items
        this.playlist.forEach((track, index) => {
            const item = document.createElement('div');
            item.className = 'playlist-item';
            if (index === this.currentTrackIndex) {
                item.classList.add('active');
            }

            item.innerHTML = `
                <div class="playlist-item-info">
                    <div class="playlist-item-title">${track.title}</div>
                    <div class="playlist-item-artist">${track.artist}</div>
                </div>
                <div class="playlist-item-duration">${this.formatTime(track.duration)}</div>
            `;

            item.addEventListener('click', () => {
                this.playTrack(index);
            });

            this.playlistContainer.appendChild(item);
        });
    }

    togglePlayPause() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    async play() {
        if (!this.currentTrack || !this.audioReady) {
            if (this.currentTrack) {
                window.desktop.showNotification('Audio is loading...', 'info');
            }
            return;
        }

        try {
            await this.audio.play();
            this.isPlaying = true;
            this.updatePlayButton();
            window.desktop.showNotification(`Playing: ${this.currentTrack.title}`, 'success');
        } catch (error) {
            console.error('Playback failed:', error);
            window.desktop.showNotification('Playback failed', 'error');
            this.isPlaying = false;
            this.updatePlayButton();
        }
    }

    pause() {
        this.audio.pause();
        this.isPlaying = false;
        this.updatePlayButton();
    }

    stop() {
        this.audio.pause();
        this.audio.currentTime = 0;
        this.isPlaying = false;
        this.currentTime = 0;
        this.updateDisplay();
    }

    previousTrack() {
        if (this.currentTrackIndex > 0) {
            this.currentTrackIndex--;
        } else {
            this.currentTrackIndex = this.playlist.length - 1;
        }
        
        this.loadCurrentTrack();
        this.currentTime = 0;
        this.updateDisplay();
        
        if (this.isPlaying) {
            this.play();
        }
    }

    nextTrack() {
        if (this.currentTrackIndex < this.playlist.length - 1) {
            this.currentTrackIndex++;
        } else {
            this.currentTrackIndex = 0;
        }
        
        this.loadCurrentTrack();
        this.currentTime = 0;
        this.updateDisplay();
        
        if (this.isPlaying) {
            this.play();
        }
    }

    playTrack(index) {
        this.currentTrackIndex = index;
        this.loadCurrentTrack();
        this.currentTime = 0;
        this.updateDisplay();
        this.play();
    }

    seekTo(percentage) {
        if (this.duration > 0 && this.audioReady) {
            const newTime = this.duration * percentage;
            this.audio.currentTime = newTime;
            this.currentTime = newTime;
            this.updateDisplay();
        }
    }

    seekRelative(seconds) {
        if (this.audioReady) {
            const newTime = Math.max(0, Math.min(this.duration, this.audio.currentTime + seconds));
            this.audio.currentTime = newTime;
        }
    }

    setVolume(percentage) {
        this.volume = Math.max(0, Math.min(1, percentage));
        this.audio.volume = this.volume;
        this.updateVolumeBar();
    }

    adjustVolume(delta) {
        this.setVolume(this.volume + delta);
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    // File import functionality
    async importMusicFiles() {
        try {
            // Create file input element
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'audio/mp3,audio/wav,audio/ogg,audio/m4a';
            input.multiple = true;
            
            input.onchange = async (event) => {
                const files = Array.from(event.target.files);
                let imported = 0;
                
                for (const file of files) {
                    try {
                        await this.importAudioFile(file);
                        imported++;
                    } catch (error) {
                        console.error('Failed to import file:', file.name, error);
                    }
                }
                
                if (imported > 0) {
                    window.desktop.showNotification(`Imported ${imported} audio file(s)`, 'success');
                    await this.loadPlaylist(); // Refresh playlist
                    this.updateDisplay();
                } else {
                    window.desktop.showNotification('No files were imported', 'error');
                }
            };
            
            input.click();
        } catch (error) {
            window.desktop.showNotification('Failed to import files', 'error');
        }
    }

    async importAudioFile(file) {
        // Store the audio file in IndexedDB
        const fileName = file.name;
        const filePath = `/home/user/Music/${fileName}`;
        
        // Check if file already exists
        const exists = await window.fileSystem.exists(filePath);
        if (exists) {
            throw new Error(`File already exists: ${fileName}`);
        }
        
        // Create file in the file system
        await window.fileSystem.createFile('/home/user/Music', fileName, file);
        
        return filePath;
    }

    // Drag and drop functionality
    setupDragAndDrop() {
        const dropZone = this.window.element;
        
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('drag-over');
        });
        
        dropZone.addEventListener('dragleave', (e) => {
            e.preventDefault();
            dropZone.classList.remove('drag-over');
        });
        
        dropZone.addEventListener('drop', async (e) => {
            e.preventDefault();
            dropZone.classList.remove('drag-over');
            
            const files = Array.from(e.dataTransfer.files);
            const audioFiles = files.filter(file => this.isAudioFile(file.name));
            
            if (audioFiles.length > 0) {
                let imported = 0;
                
                for (const file of audioFiles) {
                    try {
                        await this.importAudioFile(file);
                        imported++;
                    } catch (error) {
                        console.error('Failed to import file:', file.name, error);
                    }
                }
                
                if (imported > 0) {
                    window.desktop.showNotification(`Imported ${imported} audio file(s)`, 'success');
                    await this.loadPlaylist();
                    this.updateDisplay();
                }
            } else {
                window.desktop.showNotification('No audio files found', 'info');
            }
        });
    }

    // File management methods
    addTrackFromFile(file) {
        // This would handle actual audio file uploads
        const track = {
            id: Date.now(),
            title: file.name.replace(/\.[^/.]+$/, ''),
            artist: 'Unknown Artist',
            duration: 0, // Would be detected from file
            url: URL.createObjectURL(file),
            albumArt: null
        };

        this.playlist.push(track);
        this.savePlaylist();
        this.updateDisplay();
        
        window.desktop.showNotification('Track added to playlist', 'success');
    }

    removeTrack(index) {
        if (index >= 0 && index < this.playlist.length) {
            const track = this.playlist[index];
            this.playlist.splice(index, 1);
            
            // Adjust current track index if necessary
            if (index === this.currentTrackIndex) {
                if (this.currentTrackIndex >= this.playlist.length) {
                    this.currentTrackIndex = Math.max(0, this.playlist.length - 1);
                }
                this.loadCurrentTrack();
            } else if (index < this.currentTrackIndex) {
                this.currentTrackIndex--;
            }
            
            this.savePlaylist();
            this.updateDisplay();
            
            window.desktop.showNotification(`Removed: ${track.title}`, 'success');
        }
    }

    clearPlaylist() {
        this.playlist = [];
        this.currentTrackIndex = 0;
        this.currentTrack = null;
        this.stop();
        this.savePlaylist();
        this.updateDisplay();
        
        window.desktop.showNotification('Playlist cleared', 'success');
    }

    shufflePlaylist() {
        for (let i = this.playlist.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.playlist[i], this.playlist[j]] = [this.playlist[j], this.playlist[i]];
        }
        
        this.currentTrackIndex = 0;
        this.loadCurrentTrack();
        this.savePlaylist();
        this.updateDisplay();
        
        window.desktop.showNotification('Playlist shuffled', 'success');
    }

    // Equalizer and audio effects (placeholder for future implementation)
    showEqualizer() {
        window.desktop.showNotification('Equalizer feature coming soon!', 'info');
    }

    showVisualization() {
        window.desktop.showNotification('Audio visualization coming soon!', 'info');
    }

    // Import/Export playlist
    exportPlaylist() {
        const playlistData = JSON.stringify(this.playlist, null, 2);
        const blob = new Blob([playlistData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = 'minios-playlist.json';
        a.click();
        
        URL.revokeObjectURL(url);
        window.desktop.showNotification('Playlist exported', 'success');
    }

    importPlaylist(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedPlaylist = JSON.parse(e.target.result);
                this.playlist = [...this.playlist, ...importedPlaylist];
                this.savePlaylist();
                this.updateDisplay();
                window.desktop.showNotification('Playlist imported', 'success');
            } catch (error) {
                window.desktop.showNotification('Failed to import playlist', 'error');
            }
        };
        reader.readAsText(file);
    }

    // Cleanup when window is closed
    destroy() {
        if (this.audio) {
            this.audio.pause();
            this.audio.src = '';
            this.audio = null;
        }
        
        // Clean up any blob URLs
        this.playlist.forEach(track => {
            if (track.url && track.url.startsWith('blob:')) {
                URL.revokeObjectURL(track.url);
            }
        });
    }
}

// Register the app class globally
window.MusicPlayerApp = MusicPlayerApp;
