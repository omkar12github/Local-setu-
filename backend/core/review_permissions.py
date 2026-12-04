from rest_framework.permissions import BasePermission


# ==========================================
# ACTIVE AUTHENTICATED ACCOUNT
# ==========================================

def is_active_account(user):

    return bool(
        user
        and user.is_authenticated
        and user.is_active
    )


# ==========================================
# INDIVIDUAL USER ACCOUNT
# ==========================================

def is_individual_user(user):

    return bool(
        is_active_account(user)
        and user.role == "user"
    )


# ==========================================
# BUSINESS OWNER ACCOUNT
# ==========================================

def is_business_owner(user):

    return bool(
        is_active_account(user)
        and user.role == "business"
    )


# ==========================================
# ADMINISTRATOR ACCOUNT
# ==========================================

def is_review_admin(user):

    return bool(
        is_active_account(user)
        and user.role == "admin"
        and user.is_staff
    )


# ==========================================
# INDIVIDUAL USER PERMISSION
# ==========================================

class IsReviewUser(BasePermission):

    message = (
        "Only active individual user accounts "
        "can perform this review action."
    )

    def has_permission(self, request, view):

        return is_individual_user(request.user)


# ==========================================
# BUSINESS OWNER PERMISSION
# ==========================================

class IsReviewBusinessOwner(BasePermission):

    message = (
        "Only active business owner accounts "
        "can perform this action."
    )

    def has_permission(self, request, view):

        return is_business_owner(request.user)


# ==========================================
# ADMINISTRATOR PERMISSION
# ==========================================

class IsReviewAdmin(BasePermission):

    message = (
        "Administrator permission is required."
    )

    def has_permission(self, request, view):

        return is_review_admin(request.user)


# ==========================================
# REVIEW AUTHOR PERMISSION
# ==========================================

class IsReviewAuthor(BasePermission):

    message = (
        "You can only manage your own reviews."
    )

    def has_permission(self, request, view):

        return is_individual_user(request.user)

    def has_object_permission(
        self,
        request,
        view,
        obj
    ):

        return bool(
            is_individual_user(request.user)
            and obj.user_id == request.user.pk
        )


# ==========================================
# BUSINESS OWNERSHIP PERMISSION
# Applies to Business objects
# ==========================================

class IsReviewBusinessOwnerOfBusiness(BasePermission):

    message = (
        "You can only manage reviews "
        "for businesses that you own."
    )

    def has_permission(self, request, view):

        return is_business_owner(request.user)

    def has_object_permission(
        self,
        request,
        view,
        obj
    ):

        return bool(
            is_business_owner(request.user)
            and obj.owner_id == request.user.pk
        )


# ==========================================
# BUSINESS REVIEW OWNERSHIP PERMISSION
# Applies to BusinessReview objects
# ==========================================

class IsBusinessReviewOwner(BasePermission):

    message = (
        "You can only reply to reviews "
        "of your own businesses."
    )

    def has_permission(self, request, view):

        return is_business_owner(request.user)

    def has_object_permission(
        self,
        request,
        view,
        obj
    ):

        return bool(
            is_business_owner(request.user)
            and obj.business.owner_id
            == request.user.pk
        )


# ==========================================
# REVIEW REPLY OWNERSHIP PERMISSION
# Applies to ReviewReply objects
# ==========================================

class IsReviewReplyOwner(BasePermission):

    message = (
        "You can only manage your own "
        "business review replies."
    )

    def has_permission(self, request, view):

        return is_business_owner(request.user)

    def has_object_permission(
        self,
        request,
        view,
        obj
    ):

        return bool(
            is_business_owner(request.user)
            and obj.owner_id == request.user.pk
            and obj.review.business.owner_id
            == request.user.pk
        )


# ==========================================
# REVIEW REPORT PERMISSION
# ==========================================

class CanReportReview(BasePermission):

    message = (
        "Only active individual users and "
        "business owners can report reviews."
    )

    def has_permission(self, request, view):

        return bool(
            is_individual_user(request.user)
            or is_business_owner(request.user)
        )


# ==========================================
# REVIEW REPORT OWNERSHIP PERMISSION
# Applies to ReviewReport objects
# ==========================================

class IsReviewReportAuthor(BasePermission):

    message = (
        "You can only access your own "
        "submitted review reports."
    )

    def has_permission(self, request, view):

        return bool(
            is_individual_user(request.user)
            or is_business_owner(request.user)
        )

    def has_object_permission(
        self,
        request,
        view,
        obj
    ):

        return bool(
            (
                is_individual_user(request.user)
                or is_business_owner(request.user)
            )
            and obj.reporter_id == request.user.pk
        )