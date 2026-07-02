/* -------------------------------------------------------------
   Wellness & Meditation Centre JS Logic (Sunya Wellness)
   Handles interactive elements, audio synthesis, and form logic.
   ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    // -----------------------------------------
    // 1. Mobile Menu Navigation
    // -----------------------------------------
    const navToggle = document.querySelector('.mobile-nav-toggle');
    const navLinks = document.querySelector('.nav-links');

    if (navToggle && navLinks) {
        navToggle.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            navToggle.classList.toggle('active');
            
            // Hamburger animation
            const spans = navToggle.querySelectorAll('span');
            if (navLinks.classList.contains('active')) {
                spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
                spans[1].style.opacity = '0';
                spans[2].style.transform = 'rotate(-45deg) translate(6px, -6px)';
            } else {
                spans[0].style.transform = 'none';
                spans[1].style.opacity = '1';
                spans[2].style.transform = 'none';
            }
        });

        // Close mobile nav when clicking a link
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                const spans = navToggle.querySelectorAll('span');
                spans[0].style.transform = 'none';
                spans[1].style.opacity = '1';
                spans[2].style.transform = 'none';
            });
        });
    }

    // -----------------------------------------
    // 2. Web Audio Ambient Sound Generator
    // -----------------------------------------
    const ambientBtn = document.getElementById('ambient-btn');
    const volumeSlider = document.getElementById('ambient-volume');
    
    let audioCtx = null;
    let mainGainNode = null;
    let osc1 = null;
    let osc2 = null;
    let filterNode = null;
    let waveShaperNode = null;
    let isAmbientPlaying = false;

    function initAudio() {
        // Create Web Audio Context
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();

        // Create Nodes
        mainGainNode = audioCtx.createGain();
        filterNode = audioCtx.createBiquadFilter();
        
        // Low warm ambient frequency (F2 = 87.31Hz and C3 = 130.81Hz)
        osc1 = audioCtx.createOscillator();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(87.31, audioCtx.currentTime); // Deep warm drone

        osc2 = audioCtx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(130.81, audioCtx.currentTime); // Fifth interval harmonic
        
        // Dynamic filter LFO to make sound "breathe"
        const lfo = audioCtx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.1, audioCtx.currentTime); // Slow cycle
        
        const lfoGain = audioCtx.createGain();
        lfoGain.gain.setValueAtTime(150, audioCtx.currentTime); // Swing filter frequency by 150Hz
        
        filterNode.type = 'lowpass';
        filterNode.frequency.setValueAtTime(250, audioCtx.currentTime);
        filterNode.Q.setValueAtTime(2, audioCtx.currentTime);

        // Connections
        lfo.connect(lfoGain);
        lfoGain.connect(filterNode.frequency);
        
        osc1.connect(filterNode);
        osc2.connect(filterNode);
        filterNode.connect(mainGainNode);
        mainGainNode.connect(audioCtx.destination);

        // Start Oscillators
        osc1.start(0);
        osc2.start(0);
        lfo.start(0);

        // Set Initial Volume
        const initialVol = parseFloat(volumeSlider.value);
        mainGainNode.gain.setValueAtTime(initialVol * 0.12, audioCtx.currentTime); // Soft base volume
    }

    if (ambientBtn) {
        ambientBtn.addEventListener('click', () => {
            if (!audioCtx) {
                initAudio();
            }

            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            const playIcon = ambientBtn.querySelector('.icon-play');
            const pauseIcon = ambientBtn.querySelector('.icon-pause');

            if (!isAmbientPlaying) {
                // Fade In
                mainGainNode.gain.setValueAtTime(0, audioCtx.currentTime);
                mainGainNode.gain.linearRampToValueAtTime(parseFloat(volumeSlider.value) * 0.15, audioCtx.currentTime + 1.5);
                
                playIcon.classList.add('hidden');
                pauseIcon.classList.remove('hidden');
                ambientBtn.classList.add('active');
                ambientBtn.style.backgroundColor = 'var(--color-accent-soft)';
                isAmbientPlaying = true;
            } else {
                // Fade Out
                mainGainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.8);
                setTimeout(() => {
                    if (!isAmbientPlaying) {
                        playIcon.classList.remove('hidden');
                        pauseIcon.classList.add('hidden');
                        ambientBtn.classList.remove('active');
                        ambientBtn.style.backgroundColor = 'var(--color-bg-primary)';
                    }
                }, 800);
                isAmbientPlaying = false;
            }
        });

        // Volume Controller
        volumeSlider.addEventListener('input', (e) => {
            if (mainGainNode && isAmbientPlaying) {
                const vol = parseFloat(e.target.value);
                mainGainNode.gain.linearRampToValueAtTime(vol * 0.15, audioCtx.currentTime + 0.1);
            }
        });
    }

    // -----------------------------------------
    // 3. Interactive Breathing Guide (Sunya Breathe)
    // -----------------------------------------
    const breathingBubble = document.getElementById('breathing-bubble');
    const breathingInstruction = document.getElementById('breathing-instruction');
    const breathingCtrlBtn = document.getElementById('breathing-control-btn');
    const cycleCounter = document.getElementById('cycle-count');

    let breathingInterval = null;
    let breathingState = 0; // 0: Idle, 1: Inhale, 2: Hold, 3: Exhale, 4: Hold
    let cycleCount = 0;
    const breatheTimings = {
        inhale: 4000,
        holdIn: 4000,
        exhale: 4000,
        holdOut: 4000
    };

    function startBreathing() {
        cycleCount = 0;
        cycleCounter.textContent = cycleCount;
        breathingCtrlBtn.textContent = 'Stop Exercise';
        breathingCtrlBtn.style.backgroundColor = 'var(--color-text-muted)';
        runBreathingCycle();
    }

    function stopBreathing() {
        clearTimeout(breathingInterval);
        breathingState = 0;
        if (breathingBubble) {
            breathingBubble.style.transform = 'scale(1)';
            breathingBubble.style.transition = 'transform 1s ease';
        }
        breathingInstruction.textContent = 'Exercise Stopped';
        breathingCtrlBtn.textContent = 'Start Breathing Exercise';
        breathingCtrlBtn.style.backgroundColor = 'var(--color-accent-primary)';
    }

    function runBreathingCycle() {
        // Simple Box Breathing loop implementation
        if (breathingState === 0 || breathingState === 4) {
            // Start Inhale
            breathingState = 1;
            breathingInstruction.textContent = 'Breathe In...';
            if (breathingBubble) {
                breathingBubble.style.transition = `transform ${breatheTimings.inhale}ms cubic-bezier(0.4, 0, 0.2, 1)`;
                breathingBubble.style.transform = 'scale(2.2)';
            }
            breathingInterval = setTimeout(runBreathingCycle, breatheTimings.inhale);
        } else if (breathingState === 1) {
            // Hold Breath
            breathingState = 2;
            breathingInstruction.textContent = 'Hold & Be Still...';
            breathingInterval = setTimeout(runBreathingCycle, breatheTimings.holdIn);
        } else if (breathingState === 2) {
            // Exhale
            breathingState = 3;
            breathingInstruction.textContent = 'Slowly Release...';
            if (breathingBubble) {
                breathingBubble.style.transition = `transform ${breatheTimings.exhale}ms cubic-bezier(0.4, 0, 0.2, 1)`;
                breathingBubble.style.transform = 'scale(1)';
            }
            breathingInterval = setTimeout(runBreathingCycle, breatheTimings.exhale);
        } else if (breathingState === 3) {
            // Hold empty
            breathingState = 4;
            breathingInstruction.textContent = 'Pause & Empty...';
            cycleCount++;
            cycleCounter.textContent = cycleCount;

            if (cycleCount >= 4) {
                setTimeout(() => {
                    breathingInstruction.textContent = 'Peace. Well done.';
                    stopBreathing();
                }, breatheTimings.holdOut);
            } else {
                breathingInterval = setTimeout(runBreathingCycle, breatheTimings.holdOut);
            }
        }
    }

    if (breathingCtrlBtn) {
        breathingCtrlBtn.addEventListener('click', () => {
            if (breathingState === 0) {
                startBreathing();
            } else {
                stopBreathing();
            }
        });
    }

    // -----------------------------------------
    // 4. Testimonials Slider Carousel
    // -----------------------------------------
    const sliderTrack = document.getElementById('testimonials-track');
    const dots = document.querySelectorAll('#slider-dots .dot');
    const slides = document.querySelectorAll('.testimonial-slide');
    let currentSlide = 0;

    function goToSlide(index) {
        if (!sliderTrack) return;
        currentSlide = index;
        sliderTrack.style.transform = `translateX(-${index * 100}%)`;
        
        dots.forEach((dot, dIdx) => {
            dot.classList.toggle('active', dIdx === index);
        });

        slides.forEach((slide, sIdx) => {
            slide.classList.toggle('active', sIdx === index);
        });
    }

    dots.forEach(dot => {
        dot.addEventListener('click', (e) => {
            const index = parseInt(e.target.getAttribute('data-index'));
            goToSlide(index);
        });
    });

    // Auto rotate testimonials
    let testAutoInterval = setInterval(() => {
        if (sliderTrack) {
            let nextIndex = (currentSlide + 1) % slides.length;
            goToSlide(nextIndex);
        }
    }, 8000);

    // Pause auto rotate on interactions
    if (sliderTrack) {
        sliderTrack.parentElement.addEventListener('mouseenter', () => clearInterval(testAutoInterval));
    }

    // -----------------------------------------
    // 5. Inquire Program Selector Link Trigger
    // -----------------------------------------
    const programSelect = document.getElementById('program');
    const programInquiryLinks = document.querySelectorAll('[data-program]');

    programInquiryLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const targetProgram = link.getAttribute('data-program');
            if (programSelect) {
                programSelect.value = targetProgram;
            }
        });
    });

    // -----------------------------------------
    // 6. Contact Form Processing Simulator
    // -----------------------------------------
    const form = document.getElementById('wellness-contact-form');
    const formFeedback = document.getElementById('form-feedback');
    const submitBtn = document.getElementById('form-submit-btn');

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            
            // Visual submit state feedback
            submitBtn.textContent = 'Sending Message...';
            submitBtn.disabled = true;

            // Form Fields values
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const phone = document.getElementById('phone').value;
            const program = document.getElementById('program').value;
            const message = document.getElementById('message').value;

            // Simple async delay simulation
            setTimeout(() => {
                submitBtn.textContent = 'Send Message';
                submitBtn.disabled = false;

                formFeedback.classList.remove('hidden', 'success', 'error');
                formFeedback.classList.add('success');
                formFeedback.textContent = `Thank you, ${name}. We have received your inquiry for the "${program}". We will connect with you within 24 hours.`;

                // Reset Form Fields
                form.reset();

                // Clear success notification after 10s
                setTimeout(() => {
                    formFeedback.classList.add('hidden');
                }, 10000);

            }, 1200);
        });
    }
});
