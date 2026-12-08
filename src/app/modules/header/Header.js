import Actions from "./components/actions/Actions";
import "./Header.css";

function Header() {
    return (
        <header className="header">
            <Actions></Actions>
            <span className="header__title">Messenger</span>
        </header>
    );
}

export default Header;
