import React from "react";

const GridLayoutWrapper = ({ children }) => {
    return (
        <div className="relative w-full min-h-screen bg-transparent overflow-hidden">
            {/* CONTENT SLOT */}
            <div className="relative z-10 w-full">
                {children}
            </div>
        </div>
    );
};

export default GridLayoutWrapper;