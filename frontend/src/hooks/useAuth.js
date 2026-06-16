import { useAuthContext } from '../context/AuthContext.jsx';

// Thin hook wrapper so components import a hook rather than the context directly.
const useAuth = () => useAuthContext();

export default useAuth;
