import "./VisuallyHidden.css";

// Текст скрыт визуально, но озвучивается скринридерами (например, live-область role="status").
export const VisuallyHidden = ({ as: Tag = "span", className = "", children, ...rest }) => (
    <Tag className={`visually-hidden ${className}`.trim()} {...rest}>{children}</Tag>
);
