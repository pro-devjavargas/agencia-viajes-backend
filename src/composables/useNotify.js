import { ref } from 'vue'
import { Notyf } from 'notyf'
import 'notyf/notyf.min.css'

const SOUND_KEY = 'incruises_sound_enabled'

const cargarEstadoSonido = () =>
{
    try
    {
        const saved = localStorage.getItem(SOUND_KEY)
        return saved === null ? true : saved === 'true'
    }
    catch
    {
        return true
    }
}

export const soundEnabled = ref(cargarEstadoSonido())

export function setSoundEnabled(valor)
{
    soundEnabled.value = Boolean(valor)
    try
    {
        localStorage.setItem(SOUND_KEY, String(soundEnabled.value))
    }
    catch
    {
      // Ignorar errores de almacenamiento si aplica
    }
}

export function toggleSound()
{
    setSoundEnabled(!soundEnabled.value)
    return soundEnabled.value
}

const notyf = new Notyf({
    duration: 8000,
    position: {
        x: 'right',
        y: 'top',
    },
    dismissible: true,
    types: [
        {
            type: 'success',
            background: '#198754',
            icon: {
                className: 'fa-solid fa-circle-check',
                tagName: 'i',
                color: '#ffffff',
            },
        },
        {
            type: 'error',
            background: '#dc3545',
            icon: {
                className: 'fa-solid fa-circle-exclamation',
                tagName: 'i',
                color: '#ffffff',
            },
        },
        {
            type: 'info',
            background: '#0a192f',
            icon: {
                className: 'fa-solid fa-anchor',
                tagName: 'i',
                color: '#d4af37',
            },
        },
    ],
})

let audioCtx = null

function getAudioContext()
{
    if(typeof window === 'undefined')
        return null
    if(!audioCtx)
    {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext
        if(AudioContextClass)
            audioCtx = new AudioContextClass()
    }
    return audioCtx
}

if(typeof window !== 'undefined')
{
    const unlockAudio = async () => {
        const ctx = getAudioContext()
        if(ctx && ctx.state === 'suspended')
        {
            try
            {
                await ctx.resume()
            }
            catch
            {
                // Ignorar si aún no está permitido
            }
        }
    }

    window.addEventListener('pointerdown', unlockAudio)
    window.addEventListener('keydown', unlockAudio)
}

export async function playAlertSound({ force = false } = {})
{
    if(!force && !soundEnabled.value)
        return

    try
    {
        const ctx = getAudioContext()
        if(!ctx)
            return
        if(ctx.state === 'suspended')
            await ctx.resume()

        const now = ctx.currentTime

        // Nota 1 (Do6)
        const osc1 = ctx.createOscillator()
        const gain1 = ctx.createGain()
        osc1.type = 'sine'
        osc1.frequency.setValueAtTime(1046.5, now)
        gain1.gain.setValueAtTime(0.0001, now)
        gain1.gain.exponentialRampToValueAtTime(0.25, now + 0.02)
        gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)
        osc1.connect(gain1)
        gain1.connect(ctx.destination)
        osc1.start(now)
        osc1.stop(now + 0.26)

        // Nota 2 (Mi6)
        const osc2 = ctx.createOscillator()
        const gain2 = ctx.createGain()
        osc2.type = 'sine'
        osc2.frequency.setValueAtTime(1318.5, now + 0.14)
        gain2.gain.setValueAtTime(0.0001, now + 0.14)
        gain2.gain.exponentialRampToValueAtTime(0.28, now + 0.16)
        gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
        osc2.connect(gain2)
        gain2.connect(ctx.destination)
        osc2.start(now + 0.14)
        osc2.stop(now + 0.52)
    }
    catch
    {
      // Silencioso si el navegador bloquea la reproducción automática
    }
}

export function alternarSonido ()
{
    const activo = toggleSound()
    if(activo)
    {
        // Suena al activarlo para que el operador confirme que el audio está habilitado
        playAlertSound({ force: true })
        notyf.open({ type: 'info', message: 'Sonido de alertas activado.' })
    }
    else
    {
        notyf.open({ type: 'info', message: 'Sonido de alertas silenciado.' })
    }
    return activo
}

export function useNotify()
{
    const success = (message, { sound = false } = {}) =>
    {
        if(sound)
            playAlertSound()
        return notyf.open({ type: 'success', message })
    }

    const error = (message, { sound = false } = {}) =>
    {
        if(sound)
            playAlertSound()
        return notyf.open({ type: 'error', message })
    }

    const info = (message, { sound = true } = {}) =>
    {
        if(sound)
            playAlertSound()
        return notyf.open({ type: 'info', message })
    }

    return {
        soundEnabled,
        alternarSonido,
        success,
        error,
        info,
        playAlertSound,
    }
}