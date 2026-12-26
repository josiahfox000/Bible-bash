import config from '../firebase-config.js';
import * as local from './local.js';
const isLocal = () => new URLSearchParams(location.search).get('net') === 'local';
const T = async () => (isLocal() ? local : import('./firebase.js'));
export const openHost = async (c) => (await T()).openHost(c, config);
export const openPlayer = async (c) => (await T()).openPlayer(c, config);
export const roomExists = async (c) => (await T()).roomExists(c, config);
