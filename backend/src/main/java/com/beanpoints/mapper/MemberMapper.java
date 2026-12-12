package com.beanpoints.mapper;

import com.beanpoints.dto.CreateMemberRequest;
import com.beanpoints.dto.MemberResponse;
import com.beanpoints.dto.UpdateMemberRequest;
import com.beanpoints.entity.Member;
import org.springframework.stereotype.Component;

@Component
public class MemberMapper {

    public Member toEntity(CreateMemberRequest request) {
        Member member = new Member();

        member.updateProfile(
                request.fullName().trim(),
                request.phone().trim(),
                normalizeEmail(request.email()),
                request.dateOfBirth()
        );

        return member;
    }

    public void updateEntity(
            Member member,
            UpdateMemberRequest request
    ) {
        member.updateProfile(
                request.fullName().trim(),
                request.phone().trim(),
                normalizeEmail(request.email()),
                request.dateOfBirth()
        );
    }

    public MemberResponse toResponse(Member member) {
        return new MemberResponse(
                member.getId(),
                member.getFullName(),
                member.getPhone(),
                member.getEmail(),
                member.getDateOfBirth(),
                member.getTier(),
                member.getPointsBalance(),
                member.getLifetimePoints(),
                member.getCreatedAt(),
                member.getUpdatedAt()
        );
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }

        return email.trim();
    }
}