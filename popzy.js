Popzy.elements = [];

// Popzy

// Spell checker

//Cache scrollbar width để tránh phải tạo phần tử và tính toán nhiều lần khi mở nhiều modal
function Popzy(options = {}) {
    this.opt = Object.assign(
        {
            destroyOnclose: true,
            footer: false, // Tùy chọn hiển thị footer trong modal, nếu có thể thêm một số nút hành động vào footer như "Save", "Cancel", v.v.
            cssClass: [], // Tùy chọn thêm các lớp CSS tùy chỉnh vào phần tử modal để dễ dàng tùy chỉnh giao diện của modal thông qua CSS
            closeMethods: ["button", "overlay", "escape"],
        },
        options,
    );
    this.template = document.querySelector(`#${this.opt.templateId}`);

    if (!this.template) {
        console.error(`Template with id "${this.opt.templateId}" not found`);
        return;
    }

    const { closeMethods } = this.opt;
    this._allowButtonClose = closeMethods.includes("button");
    this._allowBackdropClose = closeMethods.includes("overlay");
    this._allowEscapeClose = closeMethods.includes("escape");

    //...

    this._footerButtons = [];

    this._handleEscapeKey = this._handleEscapeKey.bind(this);
}

Popzy.prototype._build = function () {
    const content = this.template.content.cloneNode(true);

    // Create modal element
    this._backdrop = document.createElement("div");
    this._backdrop.className = "popzy__backdrop";

    const container = document.createElement("div");
    container.className = "popzy__container";

    this.opt.cssClass.forEach((className) => {
        if (typeof className === "string") {
            container.classList.add(className);
        }
    });

    if (this._allowButtonClose) {
        const closeBtn = this._createButton("&times;", "popzy__close", () =>
            this.close(),
        );
        container.append(closeBtn);
    }

    const modalContent = document.createElement("div");
    modalContent.className = "popzy__content";

    // Append content and elements
    modalContent.append(content);
    container.append(modalContent);

    if (this.opt.footer) {
        this._modalFooter = document.createElement("div");
        this._modalFooter.className = "popzy__footer";

        // if (this._footerContent) {
        //     this._modalFooter.innerHTML = this._footerContent;
        // }

        this._renderFooterContent();
        this._renderFooterButtons();

        container.append(this._modalFooter);
    }

    this._backdrop.append(container);
    document.body.append(this._backdrop);
};

Popzy.prototype.setFooterContent = function (html) {
    this._footerContent = html;
    this._renderFooterContent();
};

//1. Tạo hàm addFooterButton để thêm nút vào footer với text và callback khi click
Popzy.prototype.addFooterButton = function (title, cssClass, callback) {
    // const button = document.createElement("button");
    // button.className = cssClass;
    // button.innerHTML = title;
    // button.onclick = callback;
    const button = this._createButton(title, cssClass, callback);
    this._footerButtons.push(button);
    this._renderFooterButtons();
};

Popzy.prototype._renderFooterContent = function () {
    if (this._modalFooter && this._footerContent) {
        this._modalFooter.innerHTML = this._footerContent;
    }
};

Popzy.prototype._renderFooterButtons = function () {
    if (this._modalFooter) {
        this._footerButtons.forEach((button) => {
            this._modalFooter.append(button);
        });
    }
};

Popzy.prototype._createButton = function (title, cssClass, callback) {
    const button = document.createElement("button");
    button.className = cssClass;
    button.innerHTML = title;
    button.onclick = callback;

    return button;
};

Popzy.prototype.open = function () {
    Popzy.elements.push(this); // Lưu tham chiếu đến instance modal hiện tại vào mảng Modal.elements

    if (!this._backdrop) {
        this._build();
    }

    setTimeout(() => {
        this._backdrop.classList.add("popzy--show");
    }, 0);

    //Disabled scroll when modal is open
    document.body.classList.add("popzy--no-scroll");
    document.body.style.paddingRight = this._getScrollbarWidth() + "px"; // Thêm padding để tránh bị nhảy layout khi scrollbar biến mất

    if (this._allowBackdropClose) {
        this._backdrop.onclick = (e) => {
            if (e.target === this._backdrop) {
                this.close();
            }
        };
    }

    if (this._allowEscapeClose) {
        document.addEventListener("keydown", this._handleEscapeKey);
    }

    // Cách cũ // this._onTransitionEnd(() => {
    //     if (typeof onClose === "function") onOpen();
    // });
    this._onTransitionEnd(this.opt.onOpen);

    return this._backdrop;
};

Popzy.prototype._handleEscapeKey = function (e) {
    const lastModal = Popzy.elements[Popzy.elements.length - 1]; // Lấy modal hiện tại (modal ở trên cùng của stack)
    if (e.key === "Escape" && this === lastModal) {
        this.close();
    }
};

Popzy.prototype._onTransitionEnd = function (callback) {
    this._backdrop.ontransitionend = (e) => {
        if (e.propertyName !== "transform") return;
        if (typeof callback === "function") callback();
    };
};

Popzy.prototype.close = function (destroy = this.opt.destroyOnclose) {
    Popzy.elements.pop(); // Loại bỏ tham chiếu đến instance modal hiện tại khỏi mảng Modal.elements khi đóng modal
    this._backdrop.classList.remove("popzy--show");

    if (this._allowEscapeClose) {
        document.removeEventListener("keydown", this._handleEscapeKey);
    }

    this._onTransitionEnd(() => {
        if (this._backdrop && destroy) {
            this._backdrop.remove();
            this._backdrop = null; // Giải phóng tham chiếu để tránh rò rỉ bộ nhớ
            this._modalFooter = null; // Giải phóng tham chiếu đến footer nếu có
        }
        //Enabled scrolling
        if (!Popzy.elements.length) {
            document.body.classList.remove("popzy--no-scroll");
            document.body.style.paddingRight = ""; // Reset padding sau khi đóng modal
        }
        if (typeof this.opt.onClose === "function") this.opt.onClose();
    });
};

Popzy.prototype.destroy = function () {
    this.close(true);
};

Popzy.prototype._getScrollbarWidth = function () {
    if (this._scrollbarWidth) return this._scrollbarWidth; // Trả về giá trị đã tính toán nếu đã có

    const div = document.createElement("div");
    Object.assign(div.style, {
        overflow: "scroll",
        position: "absolute",
        top: "-9999px",
    });

    document.body.appendChild(div); // Thêm phần tử vào DOM để có thể tính toán được kích thước

    this._scrollbarWidth = div.offsetWidth - div.clientWidth;

    document.body.removeChild(div); // Loại bỏ phần tử sau khi tính toán xong

    // getScrollbarWidth.value = scrollbarWidth;

    return this._scrollbarWidth;
};
