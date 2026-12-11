import { Notyf } from 'notyf'
import 'notyf/notyf.min.css'

const notyf = new Notyf({
    duration: 10000,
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

export function useNotify()
{
    const success = (message) => notyf.open({ type: 'success', message })
    const error = (message) => notyf.open({ type: 'error', message })
    const info = (message) => notyf.open({ type: 'info', message })

    return {
        success,
        error,
        info,
    }
}